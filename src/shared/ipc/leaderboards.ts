import type { LeaderboardKind, LeaderboardResponse } from '../godothub/leaderboards'

export interface LeaderboardsApi {
  getLeaderboard(kind: LeaderboardKind): Promise<LeaderboardResponse>
}
