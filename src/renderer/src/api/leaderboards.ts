import type { LeaderboardKind, LeaderboardResponse } from '../../../shared/godothub-leaderboards'

export function getLeaderboard(kind: LeaderboardKind): Promise<LeaderboardResponse> {
  return window.api.leaderboards.getLeaderboard(kind)
}
