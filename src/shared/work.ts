import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from './godothub-interactions'

export interface WorkApi {
  getLikeBookmarkState(workId: string, locale?: string): Promise<WorkLikeBookmarkState>
  setLiked(workId: string, liked: boolean): Promise<WorkLikedData>
  setBookmarked(workId: string, bookmarked: boolean): Promise<WorkBookmarkedData>
}
