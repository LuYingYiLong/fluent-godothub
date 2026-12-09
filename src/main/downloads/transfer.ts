import axios from 'axios'
import { createHash } from 'node:crypto'
import { constants, createReadStream, createWriteStream } from 'node:fs'
import { copyFile, link, lstat, mkdir, unlink, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { setTimeout as delay } from 'node:timers/promises'

export interface TransferMetadata {
  sizeBytes: number | null
  etag: string | null
  lastModified: string | null
}

export interface TransferOptions {
  url: string
  destination: string
  partialPath: string
  expectedSizeBytes: number | null
  expectedSha256: string | null
  etag: string | null
  lastModified: string | null
  signal: AbortSignal
  getSpeedLimit(): number
  acquireBandwidth?(requested: number, signal: AbortSignal): Promise<number>
  onMetadata(metadata: TransferMetadata): void
  onProgress(receivedBytes: number, bytesPerSecond: number): void
}

export async function getPartialSize(path: string): Promise<number> {
  try {
    const stat = await lstat(path)
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Invalid partial download file')
    return stat.size
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return 0
    throw error
  }
}

function numberHeader(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null
  const result = Number(value)
  return Number.isSafeInteger(result) ? result : null
}

function stringHeader(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

// 同目录硬链接可原子发布且不会覆盖已有文件；不支持硬链接的文件系统回退到独占复制
async function publishFile(partialPath: string, destination: string): Promise<void> {
  try {
    await link(partialPath, destination)
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (!['ENOTSUP', 'EOPNOTSUPP', 'EXDEV', 'EPERM', 'ENOSYS'].includes(code ?? '')) throw error
    await copyFile(partialPath, destination, constants.COPYFILE_EXCL)
  }
  // 发布成功后，清理失败不应把完整下载标记为失败
  await unlink(partialPath).catch(() => undefined)
}

export async function transferDownload(options: TransferOptions): Promise<{
  receivedBytes: number
  sha256: string
}> {
  const { signal } = options
  signal.throwIfAborted()
  await mkdir(dirname(options.destination), { recursive: true })
  let offset = await getPartialSize(options.partialPath)
  const strongEtag = options.etag && !options.etag.startsWith('W/') ? options.etag : null
  const validator = strongEtag ?? options.lastModified
  // 没有资源标识或预期哈希时，无法证明旧片段仍属于当前文件
  if (!validator && !options.expectedSha256) offset = 0

  let response: Awaited<ReturnType<typeof request>>
  async function request(start: number): Promise<import('axios').AxiosResponse<Readable>> {
    signal.throwIfAborted()
    return axios.get<Readable>(options.url, {
      responseType: 'stream',
      adapter: 'http',
      signal,
      timeout: 30_000,
      maxRedirects: 10,
      decompress: false,
      headers: {
        'Accept-Encoding': 'identity',
        ...(start > 0
          ? { Range: `bytes=${start}-`, ...(validator ? { 'If-Range': validator } : {}) }
          : {})
      },
      validateStatus: (status) => status === 200 || status === 206 || status === 416
    })
  }

  response = await request(offset)
  response.data.on('error', () => undefined)
  const validRange = (): boolean => {
    const match = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(String(response.headers['content-range'] ?? ''))
    if (!match) return false
    const [start, end, total] = match.slice(1).map(Number)
    const length = numberHeader(response.headers['content-length'])
    return (
      [start, end, total].every(Number.isSafeInteger) &&
      start === offset &&
      end >= start &&
      end === total - 1 &&
      (length === null || length === end - start + 1) &&
      (!strongEtag || !response.headers.etag || response.headers.etag === strongEtag) &&
      (!options.lastModified ||
        strongEtag !== null ||
        !response.headers['last-modified'] ||
        response.headers['last-modified'] === options.lastModified)
    )
  }

  // 416 或不匹配的 206 不能直接追加，退回一次完整请求
  if (response.status === 416 || (response.status === 206 && !validRange())) {
    response.data.destroy()
    offset = 0
    response = await request(0)
    response.data.on('error', () => undefined)
  }
  if (response.status === 200) offset = 0 // 服务器忽略 Range / If-Range 资源已更新
  if (response.status !== 200 && !(response.status === 206 && validRange())) {
    response.data.destroy()
    throw new Error('The server returned an invalid download range')
  }
  const encoding = response.headers['content-encoding']
  if (encoding && encoding !== 'identity') {
    response.data.destroy()
    throw new Error('Compressed download responses cannot be safely resumed')
  }
  const total =
    response.status === 206
      ? Number(String(response.headers['content-range']).split('/')[1])
      : numberHeader(response.headers['content-length'])
  if (total !== null && options.expectedSizeBytes !== null && total !== options.expectedSizeBytes) {
    response.data.destroy()
    throw new Error('Download size does not match the expected file')
  }
  // 重启整文件传输时，先清空旧片段再保存新验证器，避免中断后把旧字节当成新资源
  if (offset === 0) {
    try {
      await writeFile(options.partialPath, Buffer.alloc(0))
    } catch (error) {
      response.data.destroy()
      throw error
    }
  }
  options.onMetadata({
    sizeBytes: total ?? options.expectedSizeBytes,
    etag: stringHeader(response.headers.etag),
    lastModified: stringHeader(response.headers['last-modified'])
  })

  const hash = createHash('sha256')
  let received = offset
  let lastProgress = 0
  let speedAt = Date.now()
  let speedBytes = received
  let speed = 0
  let nextChunkAt = Date.now()
  let previousLimit = options.getSpeedLimit()
  const report = (force = false): void => {
    const now = Date.now()
    if (now - speedAt >= 500) {
      speed = Math.round(((received - speedBytes) * 1000) / (now - speedAt))
      speedAt = now
      speedBytes = received
    }
    if (force || now - lastProgress >= 200) {
      lastProgress = now
      options.onProgress(received, speed)
    }
  }

  try {
    // 哈希状态不持久化；续传前重新流式读取旧片段，随后接着哈希新字节
    if (offset > 0) {
      for await (const chunk of createReadStream(options.partialPath, { signal })) {
        hash.update(chunk as Buffer)
      }
    }
    signal.throwIfAborted()
    report(true)
    async function* meter(source: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
      for await (const chunk of source) {
        let position = 0
        while (position < chunk.length) {
          signal.throwIfAborted()
          const limit = options.getSpeedLimit()
          if (limit !== previousLimit) {
            nextChunkAt = Date.now()
            previousLimit = limit
          }
          let length = Math.min(
            chunk.length - position,
            limit > 0 ? Math.max(1, Math.min(65536, Math.floor(limit / 10))) : 65536
          )
          if (limit > 0) {
            const wait = nextChunkAt - Date.now()
            if (wait > 0) await delay(wait, undefined, { signal })
          }
          if (options.acquireBandwidth) length = await options.acquireBandwidth(length, signal)
          if (limit > 0) nextChunkAt = Math.max(nextChunkAt, Date.now()) + (length * 1000) / limit
          const part = chunk.subarray(position, position + length)
          hash.update(part)
          received += length
          const expected = total ?? options.expectedSizeBytes
          if (expected !== null && received > expected)
            throw new Error('Download exceeded the expected size')
          report()
          yield part
          position += length
        }
      }
    }
    await pipeline(
      response.data,
      meter,
      createWriteStream(options.partialPath, {
        flags: offset > 0 ? 'r+' : 'w',
        start: offset
      }),
      { signal }
    )
    signal.throwIfAborted()
    const expected = total ?? options.expectedSizeBytes
    if (expected !== null && received !== expected)
      throw new Error('Download ended before the expected size')
    const sha256 = hash.digest('hex')
    if (options.expectedSha256 && sha256 !== options.expectedSha256.toLowerCase()) {
      throw new Error('SHA256 verification failed')
    }
    signal.throwIfAborted()
    await publishFile(options.partialPath, options.destination)
    report(true)
    return { receivedBytes: received, sha256 }
  } finally {
    response.data.destroy()
  }
}
