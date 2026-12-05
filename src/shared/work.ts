import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from './godothub-interactions'
import type { UserWorksOptions, UserWorksResponse } from './godothub-works'

export interface WorkApi {
  getUserWorks(options?: UserWorksOptions): Promise<UserWorksResponse>
  getLikeBookmarkState(workId: string, locale?: string): Promise<WorkLikeBookmarkState>
  setLiked(workId: string, liked: boolean): Promise<WorkLikedData>
  setBookmarked(workId: string, bookmarked: boolean): Promise<WorkBookmarkedData>
}
