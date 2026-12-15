import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from '../godothub/interactions'
import type {
  SavedWorksOptions,
  SavedWorksResponse,
  UserWorksOptions,
  UserWorksResponse
} from '../godothub/works'
import type { WorkDetailsResponse, WorkReleasesResponse } from '../godothub/work-details'
import type { CatalogWorkDetailsResponse, CatalogWorkVersionsResponse } from '../godot/catalog'
import type { WorkDownloadVersionsResponse } from '../godothub/work-download'
import type { WorkRatingsOptions, WorkRatingsResponse } from '../godothub/public'

export interface WorkApi {
  getDetails(canonicalPath: string, locale?: string): Promise<WorkDetailsResponse>
  getReleases(canonicalPath: string, locale?: string): Promise<WorkReleasesResponse>
  getDownloadVersions(canonicalPath: string, locale?: string): Promise<WorkDownloadVersionsResponse>
  getRatings(options: WorkRatingsOptions): Promise<WorkRatingsResponse>
  getCatalogDetails(canonicalPath: string, locale?: string): Promise<CatalogWorkDetailsResponse>
  getCatalogVersions(canonicalPath: string, locale?: string): Promise<CatalogWorkVersionsResponse>
  getUserWorks(options?: UserWorksOptions): Promise<UserWorksResponse>
  getSavedWorks(options?: SavedWorksOptions): Promise<SavedWorksResponse>
  getLikeBookmarkState(workId: string, locale?: string): Promise<WorkLikeBookmarkState>
  setLiked(workId: string, liked: boolean): Promise<WorkLikedData>
  setBookmarked(workId: string, bookmarked: boolean): Promise<WorkBookmarkedData>
}
