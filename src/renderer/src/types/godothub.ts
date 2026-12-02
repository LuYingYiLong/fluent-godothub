export interface LatestGamesResponse {
  hasMore: boolean
  items: LatestGameItem[]
  nextCursor: string
}

export interface LatestGameItem {
  source: string
  work: GameSummary
}

export interface GameSummary {
  id: string
  title: string
  category: string
  canonicalPath: string
  short_description: string
  cover_image: string
  icon_image: string
  author_name: string
  author_avatar: string
  published_at: string
  version: string
  view_count: number
}
