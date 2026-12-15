import { ipcRenderer } from 'electron'
import type { CommunityApi } from '@shared/ipc/community'

export const communityApi: CommunityApi = {
  createWorkRating: (input) => ipcRenderer.invoke('community:create-work-rating', input),
  deleteWorkRating: (ratingId) => ipcRenderer.invoke('community:delete-work-rating', ratingId),
  createMediaUpload: (input) => ipcRenderer.invoke('community:create-media-upload', input),
  finalizeMediaUpload: (uploadId) => ipcRenderer.invoke('community:finalize-media-upload', uploadId),
  getMedia: (mediaId) => ipcRenderer.invoke('community:get-media', mediaId),
  getMediaVariantAccess: (mediaId, variant) =>
    ipcRenderer.invoke('community:get-media-variant-access', { mediaId, variant })
}
