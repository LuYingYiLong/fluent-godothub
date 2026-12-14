import { ipcRenderer } from 'electron'
import type { SettingsApi } from '@shared/ipc/settings'

export const settingsApi: SettingsApi = {
  get: () => ipcRenderer.invoke('settings.get'),
  save: (settings) => ipcRenderer.invoke('settings.save', settings),
  getSystemLanguages: () => ipcRenderer.invoke('settings.get-system-languages'),
  chooseDownloadDirectory: () => ipcRenderer.invoke('settings.choose-download-directory')
}
