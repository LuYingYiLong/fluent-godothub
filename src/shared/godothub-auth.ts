import { z } from 'zod'

export const godotHubUserRecordSchema = z.looseObject({
  avatar: z.string(),
  bilibili_url: z.string(),
  bio: z.string(),
  capabilities: z.unknown().nullable(),
  collectionId: z.string(),
  collectionName: z.literal('users'),
  comment_banned: z.boolean(),
  country: z.string(),
  created: z.string(),
  current_coins: z.number(),
  discord_url: z.string(),
  email: z.string(),
  full_client_enabled: z.boolean(),
  id: z.string(),
  is_muted: z.boolean(),
  last_check_in: z.string(),
  level: z.number(),
  max_held_coins: z.number(),
  max_streak_days: z.number(),
  name: z.string(),
  number_id: z.number(),
  online_last_seen: z.string(),
  steam_url: z.string(),
  streak_days: z.number(),
  terms_version: z.string(),
  total_check_in_days: z.number(),
  total_earned_coins: z.number(),
  total_online_seconds: z.number(),
  updated: z.string(),
  upload_banned: z.boolean(),
  xp: z.number()
})

export const godotHubAuthRefreshResponseSchema = z.looseObject({
  token: z.string().min(1),
  record: godotHubUserRecordSchema
})

export type GodotHubUserRecord = z.infer<typeof godotHubUserRecordSchema>
export type GodotHubAuthRefreshResponse = z.infer<typeof godotHubAuthRefreshResponseSchema>
