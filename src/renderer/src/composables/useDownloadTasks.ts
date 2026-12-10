import { computed, readonly, ref, shallowRef } from 'vue'
import {
  downloadOptionsSchema,
  downloadSnapshotSchema,
  type CreateDownloadRequest,
  type CreateEngineDownloadRequest,
  type DownloadOptionsPatch,
  type DownloadSnapshot,
  type DownloadTask
} from '../../../shared/download-task'
import type { CreateWorkDownloadRequest } from '../../../shared/godothub-work-download'

const snapshot = shallowRef<DownloadSnapshot>({
  revision: -1,
  tasks: [],
  options: downloadOptionsSchema.parse({})
})
const isInitialized = ref(false)
const errorMessage = ref('')
let initialization: Promise<void> | undefined
let unsubscribe: (() => void) | undefined
let generation = 0

function applySnapshot(input: DownloadSnapshot): void {
  const next = downloadSnapshotSchema.parse(input)
  // 先订阅再取快照，并以 revision 拒绝迟到的旧快照
  if (next.revision > snapshot.value.revision) snapshot.value = next
}

export async function refreshDownloadTasks(): Promise<void> {
  const current = generation
  const next = await window.api.downloads.getSnapshot()
  if (current === generation) {
    applySnapshot(next)
    errorMessage.value = ''
  }
}

export async function initializeDownloadTasks(): Promise<void> {
  if (isInitialized.value) return
  if (initialization) return initialization
  const current = generation
  unsubscribe ??= window.api.downloads.onChanged((next) => {
    if (current !== generation) return
    try {
      applySnapshot(next)
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : 'Invalid download task update'
    }
  })
  const pending = (async () => {
    try {
      await refreshDownloadTasks()
      if (current !== generation) return
      isInitialized.value = true
      errorMessage.value = ''
    } catch (error) {
      if (current === generation)
        errorMessage.value =
          error instanceof Error ? error.message : 'Could not load download tasks'
      throw error
    }
  })()
  initialization = pending
  void pending
    .finally(() => {
      if (initialization === pending) initialization = undefined
    })
    .catch(() => undefined)
  return pending
}

// 只解除界面订阅，不暂停主进程任务；切换路由不应中断下载
export function disposeDownloadTasks(): void {
  generation++
  unsubscribe?.()
  unsubscribe = undefined
  initialization = undefined
  isInitialized.value = false
  snapshot.value = { revision: -1, tasks: [], options: downloadOptionsSchema.parse({}) }
}

export async function createDownloadTask(request: CreateDownloadRequest): Promise<DownloadTask> {
  await initializeDownloadTasks()
  return window.api.downloads.create(request)
}

export async function createEngineDownloadTask(
  request: CreateEngineDownloadRequest
): Promise<DownloadTask> {
  await initializeDownloadTasks()
  return window.api.downloads.createEngine(request)
}

export async function createWorkDownloadTask(
  request: CreateWorkDownloadRequest
): Promise<DownloadTask> {
  await initializeDownloadTasks()
  return window.api.downloads.createWork(request)
}

async function controlDownload(
  action: 'pause' | 'resume' | 'cancel',
  id: string
): Promise<DownloadTask> {
  await initializeDownloadTasks()
  return window.api.downloads[action](id)
}
export const pauseDownloadTask = (id: string): Promise<DownloadTask> => controlDownload('pause', id)
export const resumeDownloadTask = (id: string): Promise<DownloadTask> =>
  controlDownload('resume', id)
export const cancelDownloadTask = (id: string): Promise<DownloadTask> =>
  controlDownload('cancel', id)

export async function removeDownloadTask(id: string): Promise<void> {
  await initializeDownloadTasks()
  return window.api.downloads.remove(id)
}

export async function setDownloadSpeedLimit(
  id: string,
  bytesPerSecond: number
): Promise<DownloadTask> {
  await initializeDownloadTasks()
  return window.api.downloads.setSpeedLimit(id, bytesPerSecond)
}

export async function configureDownloads(options: DownloadOptionsPatch): Promise<DownloadSnapshot> {
  await initializeDownloadTasks()
  const current = generation
  const next = await window.api.downloads.configure(options)
  if (current === generation) applySnapshot(next)
  return next
}

export async function markAllDownloadsRead(): Promise<void> {
  await initializeDownloadTasks()
  const current = generation
  const next = await window.api.downloads.markAllRead()
  if (current === generation) applySnapshot(next)
}

const downloadState = {
  tasks: computed(() => readonly(snapshot.value.tasks)),
  options: computed(() => readonly(snapshot.value.options)),
  isInitialized: readonly(isInitialized),
  errorMessage: readonly(errorMessage),
  unreadCount: computed(() => snapshot.value.tasks.filter((task) => !task.read).length),
  downloadingCount: computed(
    () => snapshot.value.tasks.filter((task) => task.status === 'downloading').length
  ),
  queuedCount: computed(
    () => snapshot.value.tasks.filter((task) => task.status === 'queued').length
  ),
  bytesPerSecond: computed(() =>
    snapshot.value.tasks.reduce((sum, task) => sum + task.bytesPerSecond, 0)
  ),
  create: createDownloadTask,
  createEngine: createEngineDownloadTask,
  createWork: createWorkDownloadTask,
  pause: pauseDownloadTask,
  resume: resumeDownloadTask,
  cancel: cancelDownloadTask,
  remove: removeDownloadTask,
  setSpeedLimit: setDownloadSpeedLimit,
  configure: configureDownloads,
  refresh: refreshDownloadTasks,
  markAllRead: markAllDownloadsRead,
  chooseSavePath: (fileName: string) => window.api.downloads.chooseSavePath(fileName),
  showInFolder: (id: string) => window.api.downloads.showInFolder(id)
}

export function useDownloadTasks(): typeof downloadState {
  void initializeDownloadTasks().catch(() => undefined)
  return downloadState
}

if (import.meta.hot) import.meta.hot.dispose(disposeDownloadTasks)
