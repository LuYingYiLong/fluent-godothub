import { ipcRenderer } from 'electron'
import type { WorkApi } from '@shared/ipc/work'

export const workApi: WorkApi = {
  getDetails: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('work:get-details', { canonicalPath, locale }),
  getReleases: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('work:get-releases', { canonicalPath, locale }),
  getDownloadVersions: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('work:get-download-versions', { canonicalPath, locale }),
  getRatings: (options) => ipcRenderer.invoke('work:get-ratings', options),
  getCatalogDetails: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('work:get-catalog-details', { canonicalPath, locale }),
  getCatalogVersions: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('work:get-catalog-versions', { canonicalPath, locale }),
  getUserWorks: (options = {}) => ipcRenderer.invoke('work:get-user-works', options),
  getSavedWorks: (options = {}) => ipcRenderer.invoke('work:get-saved-works', options),
  getLikeBookmarkState: (workId, locale = 'en') =>
    ipcRenderer.invoke('work:get-like-bookmark-state', { workId, locale }),
  setLiked: (workId, liked) => ipcRenderer.invoke('work:set-liked', { workId, liked }),
  setBookmarked: (workId, bookmarked) =>
    ipcRenderer.invoke('work:set-bookmarked', { workId, bookmarked })
}
