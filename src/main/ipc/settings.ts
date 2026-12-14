import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { appSettingsSchema } from '@shared/app/settings'
import { loadSettings, saveSettings, validateDownloadDirectory } from '../settings'
import type { MainIpcContext } from './context'

export function registerSettingsIpcHandlers(context: MainIpcContext): void {
  ipcMain.handle('settings.get', async (event) => {
    context.assertTrustedIpcSender(event)
    return loadSettings()
  })

  ipcMain.handle('settings.get-system-languages', (event) => {
    context.assertTrustedIpcSender(event)
    return app.getPreferredSystemLanguages()
  })

  ipcMain.handle('settings.save', async (event, settings: unknown) => {
    context.assertTrustedIpcSender(event)
    const validated = appSettingsSchema.parse(settings)
    const saved = await saveSettings(validated)
    context.applySettings(saved)
    return saved
  })

  ipcMain.handle('settings.choose-download-directory', async (event) => {
    context.assertTrustedIpcSender(event)
    const saved = await loadSettings()
    const options: Electron.OpenDialogOptions = {
      defaultPath: saved.downloads.directory,
      properties: ['openDirectory']
    }
    if (process.platform === 'darwin') options.properties?.push('createDirectory')
    const window = BrowserWindow.fromWebContents(event.sender)
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)
    const directory = result.filePaths[0]
    if (result.canceled || !directory) return null
    await validateDownloadDirectory(directory)
    return directory
  })
}
