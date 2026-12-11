import { ipcRenderer } from 'electron'
import type { WorkUploadApi } from '@shared/work-upload'

export const workUploadApi: WorkUploadApi = {
  getTags: () => ipcRenderer.invoke('work-upload:get-tags'),
  getResourceClassifications: () => ipcRenderer.invoke('work-upload:get-resource-classifications'),
  getDeveloperTerms: () => ipcRenderer.invoke('work-upload:get-developer-terms')
}
