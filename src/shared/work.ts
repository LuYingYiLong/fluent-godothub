import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from './godothub-interactions'
import type { UserWorksOptions, UserWorksResponse } from './godothub-works'
import type { WorkDetailsResponse } from './godothub-work-details'

export interface WorkApi {
  getDetails(canonicalPath: string, locale?: string): Promise<WorkDetailsResponse>
  getUserWorks(options?: UserWorksOptions): Promise<UserWorksResponse>
  getLikeBookmarkState(workId: string, locale?: string): Promise<WorkLikeBookmarkState>
  setLiked(workId: string, liked: boolean): Promise<WorkLikedData>
  setBookmarked(workId: string, bookmarked: boolean): Promise<WorkBookmarkedData>
}
