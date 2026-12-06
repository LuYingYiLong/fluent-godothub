import { ipcRenderer } from 'electron'
import type { WorkApi } from '../shared/work'

export const workApi: WorkApi = {
  getDetails: (canonicalPath, locale = 'zh') =>
    ipcRenderer.invoke('work:get-details', { canonicalPath, locale }),
  getReleases: (canonicalPath, locale = 'zh') =>
    ipcRenderer.invoke('work:get-releases', { canonicalPath, locale }),
  getCatalogDetails: (canonicalPath, locale = 'zh') =>
    ipcRenderer.invoke('work:get-catalog-details', { canonicalPath, locale }),
  getCatalogVersions: (canonicalPath, locale = 'zh') =>
    ipcRenderer.invoke('work:get-catalog-versions', { canonicalPath, locale }),
  getUserWorks: (options = {}) => ipcRenderer.invoke('work:get-user-works', options),
  getLikeBookmarkState: (workId, locale = 'zh') =>
    ipcRenderer.invoke('work:get-like-bookmark-state', { workId, locale }),
  setLiked: (workId, liked) => ipcRenderer.invoke('work:set-liked', { workId, liked }),
  setBookmarked: (workId, bookmarked) =>
    ipcRenderer.invoke('work:set-bookmarked', { workId, bookmarked })
}
