import { ipcRenderer } from 'electron'
import type { ProfilesApi } from '@shared/ipc/profiles'

export const profilesApi: ProfilesApi = {
  getUser: (identifier) => ipcRenderer.invoke('profiles:get-user', identifier),
  getAuthorWorks: (options) => ipcRenderer.invoke('profiles:get-author-works', options),
  getUserRatings: (options) => ipcRenderer.invoke('profiles:get-user-ratings', options)
}
