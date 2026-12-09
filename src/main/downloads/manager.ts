import { randomUUID } from 'node:crypto'
import { copyFile, lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, isAbsolute, join, normalize, resolve } from 'node:path'
import { z } from 'zod'
import {
  createDownloadRequestSchema,
  downloadOptionsPatchSchema,
  downloadOptionsSchema,
  downloadTaskSchema,
  type CreateDownloadRequest,
  type DownloadOptions,
  type DownloadOptionsPatch,
  type DownloadSnapshot,
  type DownloadTask
} from '../../shared/download-task'
import { getPartialSize, transferDownload } from './transfer'
import { DownloadBandwidth } from './bandwidth'

const storeSchema = z.object({
  version: z.literal(1),
  revision: z.number().int().nonnegative(),
  options: downloadOptionsSchema,
  tasks: z.array(downloadTaskSchema)
})
type ActiveTransfer = {
  controller: AbortController
  action: 'pause' | 'cancel' | null
  done: Promise<void>
}

function pathKey(path: string): string {
  const value = normalize(resolve(path))
  return process.platform === 'win32' ? value.toLowerCase() : value
}

async function exists(path: string): Promise<boolean> {
  try {
    await lstat(path)
    return true
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw error
  }
}

export class DownloadManager {
  private bandwidth = new DownloadBandwidth()
  private tasks = new Map<string, DownloadTask>()
  private active = new Map<string, ActiveTransfer>()
  private controls = new Map<string, Promise<unknown>>()
  private reservations = new Set<string>()
  private listeners = new Set<(snapshot: DownloadSnapshot) => void>()
  private options: DownloadOptions = downloadOptionsSchema.parse({})
  private revision = 0
  private stopping = false
  private shutdownPromise: Promise<void> | undefined
  private initialized = false
  private writes: Promise<void> = Promise.resolve()
  private persistTimer: ReturnType<typeof setTimeout> | undefined
  private publishTimer: ReturnType<typeof setTimeout> | undefined

  constructor(
    private readonly config: {
      storagePath: string
      defaultDirectory: string
      onError?: (error: unknown) => void
    }
  ) {}

  async initialize(): Promise<void> {
    if (this.initialized) return
    let raw: unknown
    try {
      raw = JSON.parse(await readFile(this.config.storagePath, 'utf8'))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        // 备份坏记录后再建立新目录，不静默覆盖唯一副本
        await copyFile(
          this.config.storagePath,
          `${this.config.storagePath}.corrupt-${randomUUID()}`
        )
        this.config.onError?.(error)
      }
    }
    if (raw !== undefined) {
      const parsed = storeSchema.safeParse(raw)
      if (!parsed.success) {
        await copyFile(
          this.config.storagePath,
          `${this.config.storagePath}.corrupt-${randomUUID()}`
        )
        this.config.onError?.(parsed.error)
      } else {
        this.options = parsed.data.options
        this.revision = parsed.data.revision
        for (const task of parsed.data.tasks) {
          if (
            !isAbsolute(task.destination) ||
            basename(task.destination) !== task.fileName ||
            this.tasks.has(task.id)
          )
            continue
          if (
            [...this.tasks.values()].some(
              (item) => pathKey(item.destination) === pathKey(task.destination)
            )
          )
            continue
          task.bytesPerSecond = 0
          if (task.status === 'downloading' || task.status === 'queued') {
            task.status = 'paused'
            task.updatedAt = new Date().toISOString()
          }
          if (task.status !== 'completed' && task.status !== 'canceled') {
            try {
              task.receivedBytes = await getPartialSize(this.partialPath(task))
            } catch {
              task.status = 'failed'
              task.error = 'The partial download file cannot be read'
              task.read = false
            }
          }
          this.tasks.set(task.id, task)
        }
      }
    }
    this.initialized = true
    this.revision++
    await this.persist()
  }

  getSnapshot(): DownloadSnapshot {
    return structuredClone({
      revision: this.revision,
      tasks: [...this.tasks.values()],
      options: this.options
    })
  }

  getDefaultDirectory(): string {
    return this.config.defaultDirectory
  }

  async markAllRead(): Promise<DownloadSnapshot> {
    this.checkReady()
    let changed = false
    for (const task of this.tasks.values()) {
      if (task.read) continue
      task.read = true
      changed = true
    }
    if (changed) {
      this.changed()
      await this.persist()
    }
    return this.getSnapshot()
  }

  // 应用设置是目录和全局限速的持久化来源；不修改已创建任务的路径
  applyPreferences(directory: string, maxBytesPerSecond: number): void {
    this.checkReady()
    if (!isAbsolute(directory)) throw new Error('Download directory must be absolute')
    this.bandwidth.setLimit(maxBytesPerSecond)
    this.config.defaultDirectory = resolve(directory)
  }

  onChanged(listener: (snapshot: DownloadSnapshot) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  private partialPath(task: DownloadTask): string {
    return `${task.destination}.${task.id}.part`
  }

  private checkReady(): void {
    if (!this.initialized || this.stopping) throw new Error('The download manager is unavailable')
  }

  private getTask(id: string): DownloadTask {
    const task = this.tasks.get(id)
    if (!task) throw new Error('Download task not found')
    return task
  }

  private publish(): void {
    clearTimeout(this.publishTimer)
    this.publishTimer = undefined
    const snapshot = this.getSnapshot()
    for (const listener of this.listeners) {
      try {
        listener(snapshot)
      } catch (error) {
        this.config.onError?.(error)
      }
    }
  }

  private changed(task?: DownloadTask, immediate = true): void {
    if (task) task.updatedAt = new Date().toISOString()
    this.revision++
    if (immediate) this.publish()
    else if (!this.publishTimer) this.publishTimer = setTimeout(() => this.publish(), 250)
    if (!this.persistTimer) {
      this.persistTimer = setTimeout(() => {
        this.persistTimer = undefined
        void this.persist().catch((error: unknown) => this.config.onError?.(error))
      }, 1000)
      this.persistTimer.unref()
    }
  }

  private persist(): Promise<void> {
    clearTimeout(this.persistTimer)
    this.persistTimer = undefined
    const data = JSON.stringify({ version: 1, ...this.getSnapshot() })
    // 写入串行化，临时文件 + rename 避免记录被半次写入截断
    this.writes = this.writes
      .catch(() => undefined)
      .then(async () => {
        await mkdir(dirname(this.config.storagePath), { recursive: true })
        const temporary = `${this.config.storagePath}.tmp`
        await writeFile(temporary, data, 'utf8')
        await rename(temporary, this.config.storagePath)
      })
    return this.writes
  }

  private destinationUsed(path: string): boolean {
    const key = pathKey(path)
    return (
      this.reservations.has(key) ||
      [this.config.storagePath, `${this.config.storagePath}.tmp`].some(
        (item) => pathKey(item) === key
      ) ||
      [...this.tasks.values()].some(
        (task) => pathKey(task.destination) === key || pathKey(this.partialPath(task)) === key
      )
    )
  }

  async create(input: CreateDownloadRequest): Promise<DownloadTask> {
    this.checkReady()
    const request = createDownloadRequestSchema.parse(input)
    if (request.destination && !isAbsolute(request.destination))
      throw new Error('Save path must be absolute')
    const original = request.destination ?? join(this.config.defaultDirectory, request.fileName)
    let destination = original
    let suffix = 0
    // await 文件检查之前预占路径，防止并发创建两个任务写到同一文件
    while (true) {
      if (!this.destinationUsed(destination)) {
        this.reservations.add(pathKey(destination))
        try {
          if (!(await exists(destination))) break
        } catch (error) {
          this.reservations.delete(pathKey(destination))
          throw error
        }
        this.reservations.delete(pathKey(destination))
      }
      if (request.destination) throw new Error('The save path is already in use')
      const extension = extname(original)
      destination = join(
        dirname(original),
        `${basename(original, extension)} (${++suffix})${extension}`
      )
    }
    try {
      this.checkReady()
      const now = new Date().toISOString()
      const task = downloadTaskSchema.parse({
        id: randomUUID(),
        source: request.source,
        url: request.url,
        fileName: basename(destination),
        destination,
        sizeBytes: request.expectedSizeBytes ?? null,
        expectedSizeBytes: request.expectedSizeBytes ?? null,
        expectedSha256: request.expectedSha256?.toLowerCase() ?? null,
        maxBytesPerSecond: request.maxBytesPerSecond ?? this.options.defaultMaxBytesPerSecond,
        receivedBytes: 0,
        status: 'queued',
        read: false,
        error: null,
        createdAt: now,
        updatedAt: now
      })
      this.tasks.set(task.id, task)
      this.changed(task)
      try {
        await this.persist()
      } catch (error) {
        this.tasks.delete(task.id)
        this.changed()
        throw error
      }
      this.pump()
      return structuredClone(task)
    } finally {
      this.reservations.delete(pathKey(destination))
    }
  }

  private pump(): void {
    if (this.stopping) return
    for (const task of this.tasks.values()) {
      if (this.active.size >= this.options.maxConcurrent) break
      if (task.status !== 'queued' || this.active.has(task.id)) continue
      const entry: ActiveTransfer = {
        controller: new AbortController(),
        action: null,
        done: Promise.resolve()
      }
      this.active.set(task.id, entry)
      task.status = 'downloading'
      this.changed(task)
      entry.done = this.run(task, entry)
    }
  }

  private async run(task: DownloadTask, entry: ActiveTransfer): Promise<void> {
    try {
      const result = await transferDownload({
        ...task,
        partialPath: this.partialPath(task),
        signal: entry.controller.signal,
        getSpeedLimit: () => task.maxBytesPerSecond,
        acquireBandwidth: (bytes, signal) => this.bandwidth.acquire(bytes, signal),
        onMetadata: (metadata) => {
          Object.assign(task, metadata)
          this.changed(task, false)
        },
        onProgress: (receivedBytes, bytesPerSecond) => {
          task.receivedBytes = receivedBytes
          task.bytesPerSecond = bytesPerSecond
          this.changed(task, false)
        }
      })
      task.receivedBytes = result.receivedBytes
      task.sizeBytes = result.receivedBytes
      task.actualSha256 = result.sha256
      task.status = 'completed'
      task.error = null
    } catch (error) {
      try {
        task.receivedBytes = await getPartialSize(this.partialPath(task))
      } catch {
        /* 保留最后一次进度 */
      }
      if (entry.action === 'cancel') {
        try {
          await this.discardPartial(task)
          task.status = 'canceled'
          task.error = null
        } catch (cleanupError) {
          task.status = 'failed'
          task.error = axiosMessage(cleanupError)
        }
      } else if (entry.action === 'pause') {
        task.status = 'paused'
        task.error = null
      } else {
        task.status = 'failed'
        task.error = axiosMessage(error)
      }
    } finally {
      // 进度、暂停和取消不产生新通知；新的下载结果需要重新阅读
      if (task.status === 'completed' || task.status === 'failed') task.read = false
      task.bytesPerSecond = 0
      this.active.delete(task.id)
      this.changed(task)
      try {
        await this.persist()
      } catch (error) {
        this.config.onError?.(error)
      }
      this.pump()
    }
  }

  private async discardPartial(task: DownloadTask): Promise<void> {
    try {
      await unlink(this.partialPath(task))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    task.receivedBytes = 0
    task.etag = null
    task.lastModified = null
  }

  // 同任务控制命令串行，避免取消清理片段时另一个调用已开始续传
  private control<T>(id: string, action: () => Promise<T>): Promise<T> {
    const previous = this.controls.get(id) ?? Promise.resolve()
    const result = previous.catch(() => undefined).then(action)
    this.controls.set(id, result)
    void result
      .finally(() => {
        if (this.controls.get(id) === result) this.controls.delete(id)
      })
      .catch(() => undefined)
    return result
  }

  pause(id: string): Promise<DownloadTask> {
    return this.control(id, () => this.doPause(id))
  }

  resume(id: string): Promise<DownloadTask> {
    return this.control(id, () => this.doResume(id))
  }

  cancel(id: string): Promise<DownloadTask> {
    return this.control(id, () => this.doCancel(id))
  }

  remove(id: string): Promise<void> {
    return this.control(id, () => this.doRemove(id))
  }

  setSpeedLimit(id: string, bytesPerSecond: number): Promise<DownloadTask> {
    return this.control(id, () => this.doSetSpeedLimit(id, bytesPerSecond))
  }

  private async doPause(id: string): Promise<DownloadTask> {
    this.checkReady()
    const task = this.getTask(id)
    const entry = this.active.get(id)
    if (entry) {
      if (entry.action !== 'cancel') entry.action = 'pause'
      entry.controller.abort()
      await entry.done
    } else if (task.status === 'queued') {
      task.status = 'paused'
      this.changed(task)
      await this.persist()
    }
    return structuredClone(task)
  }

  private async doResume(id: string): Promise<DownloadTask> {
    this.checkReady()
    const entry = this.active.get(id)
    if (entry) {
      if (!entry.action) return structuredClone(this.getTask(id))
      await entry.done
    }
    this.checkReady()
    const task = this.getTask(id)
    if (task.status === 'completed' || task.status === 'canceled')
      throw new Error('This download cannot be resumed')
    if (task.status !== 'queued' && task.status !== 'downloading') {
      task.status = 'queued'
      task.error = null
      this.changed(task)
      await this.persist()
    }
    this.pump()
    return structuredClone(task)
  }

  private async doCancel(id: string): Promise<DownloadTask> {
    this.checkReady()
    const task = this.getTask(id)
    const entry = this.active.get(id)
    if (entry) {
      entry.action = 'cancel'
      entry.controller.abort()
      await entry.done
    } else if (task.status !== 'completed') {
      // 先改状态，阻止另一个完成事件将此任务取出队列
      task.status = 'canceled'
      this.changed(task)
      await this.discardPartial(task)
      await this.persist()
    }
    return structuredClone(task)
  }

  private async doRemove(id: string): Promise<void> {
    this.checkReady()
    const task = this.getTask(id)
    if (this.active.has(id) || task.status === 'queued')
      throw new Error('Pause or cancel the download before removing it')
    await this.discardPartial(task)
    this.tasks.delete(id)
    this.changed()
    await this.persist()
  }

  private async doSetSpeedLimit(id: string, bytesPerSecond: number): Promise<DownloadTask> {
    this.checkReady()
    const task = this.getTask(id)
    task.maxBytesPerSecond = z.number().int().nonnegative().safe().parse(bytesPerSecond)
    this.changed(task)
    await this.persist()
    return structuredClone(task)
  }

  async configure(patch: DownloadOptionsPatch): Promise<DownloadSnapshot> {
    this.checkReady()
    const defined = Object.fromEntries(
      Object.entries(downloadOptionsPatchSchema.parse(patch)).filter(
        ([, value]) => value !== undefined
      )
    )
    this.options = downloadOptionsSchema.parse({
      ...this.options,
      ...defined
    })
    this.changed()
    await this.persist()
    this.pump()
    return this.getSnapshot()
  }

  shutdown(): Promise<void> {
    this.shutdownPromise ??= this.stop()
    return this.shutdownPromise
  }

  private async stop(): Promise<void> {
    this.stopping = true
    for (const task of this.tasks.values()) {
      const entry = this.active.get(task.id)
      if (entry) {
        if (entry.action !== 'cancel') entry.action = 'pause'
        entry.controller.abort()
      } else if (task.status === 'queued') {
        task.status = 'paused'
        this.changed(task)
      }
    }
    await Promise.allSettled([...this.active.values()].map((entry) => entry.done))
    await Promise.allSettled(this.controls.values())
    clearTimeout(this.publishTimer)
    this.publish()
    await this.persist()
  }
}

function axiosMessage(error: unknown): string {
  // 不把 Axios config / 请求头或完整错误对象发给渲染进程
  return error instanceof Error ? error.message.slice(0, 400) : 'Download failed'
}
