import type {
  CreateDownloadRequest,
  CreateEngineDownloadRequest,
  DownloadOptionsPatch,
  DownloadSnapshot,
  DownloadTask
} from '../app/download-task'
import type { CreateWorkDownloadRequest } from '../godothub/work-download'

export interface DownloadApi {
  create(request: CreateDownloadRequest): Promise<DownloadTask>
  createEngine(request: CreateEngineDownloadRequest): Promise<DownloadTask>
  createWork(request: CreateWorkDownloadRequest): Promise<DownloadTask>
  getSnapshot(): Promise<DownloadSnapshot>
  markAllRead(): Promise<DownloadSnapshot>
  pause(id: string): Promise<DownloadTask>
  resume(id: string): Promise<DownloadTask>
  cancel(id: string): Promise<DownloadTask>
  remove(id: string): Promise<void>
  setSpeedLimit(id: string, bytesPerSecond: number): Promise<DownloadTask>
  configure(options: DownloadOptionsPatch): Promise<DownloadSnapshot>
  chooseSavePath(fileName: string): Promise<string | null>
  showInFolder(id: string): Promise<void>
  onChanged(callback: (snapshot: DownloadSnapshot) => void): () => void
}
