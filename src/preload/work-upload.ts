import { ipcRenderer, webUtils } from 'electron'
import type { WorkUploadApi } from '@shared/ipc/work-upload'

export const workUploadApi: WorkUploadApi = {
  getTags: () => ipcRenderer.invoke('work-upload:get-tags'),
  getResourceClassifications: () => ipcRenderer.invoke('work-upload:get-resource-classifications'),
  getDeveloperTerms: () => ipcRenderer.invoke('work-upload:get-developer-terms'),
  createSubmission: () => ipcRenderer.invoke('work-upload:create-submission'),
  getSubmission: (workId) => ipcRenderer.invoke('work-upload:get-submission', workId),
  getVersionHistory: (options) => ipcRenderer.invoke('work-upload:get-version-history', options),
  getStoreIdentifier: (workId) => ipcRenderer.invoke('work-upload:get-store-identifier', workId),
  setStoreIdentifier: (workId, identifier, previousIdentifier) =>
    ipcRenderer.invoke('work-upload:set-store-identifier', {
      workId,
      identifier,
      previousIdentifier
    }),
  uploadAsset: async ({ submissionId, role, file, packageKind, requestId }) => {
    const filePath = webUtils.getPathForFile(
      file as Parameters<typeof webUtils.getPathForFile>[0]
    )
    const fileBytes = filePath ? undefined : new Uint8Array(await file.arrayBuffer())
    if (fileBytes && fileBytes.byteLength > 32 * 1024 * 1024) {
      throw new Error('In-memory upload files must be 32 MiB or smaller')
    }

    const payload = {
      submissionId,
      role,
      fileName: file.name,
      size: file.size,
      contentType: file.type || 'application/octet-stream',
      packageKind,
      requestId,
      ...(filePath ? { filePath } : { bytes: fileBytes })
    }

    return ipcRenderer.invoke('work-upload:upload-asset', payload)
  },
  saveDraft: (options) => ipcRenderer.invoke('work-upload:save-draft', options)
}
