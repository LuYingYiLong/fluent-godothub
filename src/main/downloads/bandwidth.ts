import { performance } from 'node:perf_hooks'

interface PendingBytes {
  requested: number
  signal: AbortSignal
  resolve(bytes: number): void
  reject(error: unknown): void
  onAbort(): void
}

/** 所有任务共享的 FIFO 带宽预算，每次最多放行约 100ms 的额度 */
export class DownloadBandwidth {
  private limit = 0
  private nextAt = 0
  private queue: PendingBytes[] = []
  private timer: ReturnType<typeof setTimeout> | undefined

  setLimit(bytesPerSecond: number): void {
    if (!Number.isSafeInteger(bytesPerSecond) || bytesPerSecond < 0)
      throw new Error('Invalid bandwidth limit')
    if (this.limit === bytesPerSecond) return
    this.limit = bytesPerSecond
    this.nextAt = performance.now()
    clearTimeout(this.timer)
    this.timer = undefined
    this.drain()
  }

  acquire(requested: number, signal: AbortSignal): Promise<number> {
    signal.throwIfAborted()
    if (this.limit === 0) return Promise.resolve(requested)
    return new Promise((resolve, reject) => {
      const pending: PendingBytes = {
        requested,
        signal,
        resolve,
        reject,
        onAbort: () => {
          const index = this.queue.indexOf(pending)
          if (index >= 0) this.queue.splice(index, 1)
          signal.removeEventListener('abort', pending.onAbort)
          reject(signal.reason)
          if (this.queue.length === 0) {
            clearTimeout(this.timer)
            this.timer = undefined
          }
        }
      }
      signal.addEventListener('abort', pending.onAbort, { once: true })
      this.queue.push(pending)
      this.drain()
    })
  }

  private drain(): void {
    if (this.timer) return
    while (this.queue.length) {
      const now = performance.now()
      const wait = this.limit > 0 ? this.nextAt - now : 0
      if (wait > 0) {
        this.timer = setTimeout(() => {
          this.timer = undefined
          this.drain()
        }, Math.ceil(wait))
        return
      }
      const pending = this.queue.shift()!
      pending.signal.removeEventListener('abort', pending.onAbort)
      if (pending.signal.aborted) {
        pending.reject(pending.signal.reason)
        continue
      }
      const bytes =
        this.limit === 0
          ? pending.requested
          : Math.min(pending.requested, Math.max(1, Math.min(65536, Math.floor(this.limit / 10))))
      this.nextAt = this.limit > 0 ? Math.max(this.nextAt, now) + (bytes * 1000) / this.limit : now
      pending.resolve(bytes)
    }
  }
}
