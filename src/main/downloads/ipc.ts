import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { dirname, join } from 'node:path'
import log from 'electron-log'
import {
  createDownloadRequestSchema,
  createEngineDownloadRequestSchema,
  downloadFileNameSchema,
  downloadOptionsPatchSchema,
  downloadSpeedRequestSchema,
  downloadTaskIdSchema
} from '../../shared/download-task'
import { getDownloadUrl, getEngineCatalog } from '../engine'
import { DownloadManager } from './manager'
import { loadSettings } from '../settings'
import type { AppSettings } from '../../shared/settings'

let manager: DownloadManager | undefined

export async function initializeDownloads(): Promise<void> {
  const settings = await loadSettings()
  manager = new DownloadManager({
    storagePath: join(app.getPath('userData'), 'downloads.json'),
    defaultDirectory: settings.downloads.directory,
    onError: (error) => log.error('Download manager operation failed', error)
  })
  await manager.initialize()
  applyDownloadSettings(settings.downloads)
}

export function applyDownloadSettings(settings: AppSettings['downloads']): void {
  manager?.applyPreferences(settings.directory, settings.rateLimitKB * 1024)
}

export function setupDownloadIpc(
  assertTrusted: (event: Electron.IpcMainInvokeEvent) => void,
  isTrustedUrl: (url: string) => boolean
): void {
  const getManager = (): DownloadManager => {
    if (!manager) throw new Error('The download manager is unavailable')
    return manager
  }
  manager?.onChanged((snapshot) => {
    for (const window of BrowserWindow.getAllWindows()) {
      const contents = window.webContents
      if (!contents.isDestroyed() && isTrustedUrl(contents.getURL()))
        contents.send('downloads:changed', snapshot)
    }
  })
  ipcMain.handle('downloads:get-snapshot', (event) => {
    assertTrusted(event)
    return getManager().getSnapshot()
  })
  ipcMain.handle('downloads:mark-all-read', (event) => {
    assertTrusted(event)
    return getManager().markAllRead()
  })
  ipcMain.handle('downloads:create', (event, input: unknown) => {
    assertTrusted(event)
    return getManager().create(createDownloadRequestSchema.parse(input))
  })
  ipcMain.handle('downloads:create-engine', async (event, input: unknown) => {
    assertTrusted(event)
    const request = createEngineDownloadRequestSchema.parse(input)
    const catalog = await getEngineCatalog()
    const release = catalog.releases.find(
      (item) => item.version === request.version && item.channel === request.channel
    )
    const build = release?.builds.find((item) => item.fileName === request.fileName)
    if (!build) throw new Error('Engine download file not found in the catalog')
    const resolved = await getDownloadUrl({ kind: build.channel, url: build.url })
    if (resolved.kind !== build.channel)
      throw new Error('The mirror returned a different engine channel')
    return getManager().create({
      source: {
        kind: 'engine',
        version: build.version,
        edition: build.edition,
        platform: build.platform ?? 'all',
        arch: build.arch,
        channel: build.channel
      },
      url: resolved.url,
      fileName: build.fileName,
      destination: request.destination,
      maxBytesPerSecond: request.maxBytesPerSecond,
      expectedSizeBytes: build.sizeBytes,
      expectedSha256: build.sha256
    })
  })
  for (const action of ['pause', 'resume', 'cancel', 'remove'] as const) {
    ipcMain.handle(`downloads:${action}`, (event, id: unknown) => {
      assertTrusted(event)
      return getManager()[action](downloadTaskIdSchema.parse(id))
    })
  }
  ipcMain.handle('downloads:set-speed-limit', (event, input: unknown) => {
    assertTrusted(event)
    const request = downloadSpeedRequestSchema.parse(input)
    return getManager().setSpeedLimit(request.id, request.bytesPerSecond)
  })
  ipcMain.handle('downloads:configure', (event, input: unknown) => {
    assertTrusted(event)
    return getManager().configure(downloadOptionsPatchSchema.parse(input))
  })
  ipcMain.handle('downloads:choose-save-path', async (event, fileName: unknown) => {
    assertTrusted(event)
    const options: Electron.SaveDialogOptions = {
      defaultPath: join(getManager().getDefaultDirectory(), downloadFileNameSchema.parse(fileName)),
      properties: ['createDirectory', 'showOverwriteConfirmation']
    }
    const window = BrowserWindow.fromWebContents(event.sender)
    const result = window
      ? await dialog.showSaveDialog(window, options)
      : await dialog.showSaveDialog(options)
    return result.canceled ? null : (result.filePath ?? null)
  })
  ipcMain.handle('downloads:show-in-folder', async (event, id: unknown) => {
    assertTrusted(event)
    const task = getManager()
      .getSnapshot()
      .tasks.find((item) => item.id === downloadTaskIdSchema.parse(id))
    if (!task) throw new Error('Download task not found')
    // 未完成的任务只显示目录，不把临时文件伪装成最终文件
    if (task.status === 'completed') shell.showItemInFolder(task.destination)
    else {
      const error = await shell.openPath(dirname(task.destination))
      if (error) throw new Error(error)
    }
  })
}

export async function shutdownDownloads(): Promise<void> {
  await manager?.shutdown()
}
