import { z } from 'zod'
import {
  communityMapResponseSchema,
  type CommunityMapResponse
} from '@renderer/types/community-map'

export const COMMUNITY_MAP_CACHE_TTL = 7 * 24 * 60 * 60 * 1000

const cacheEntrySchema = z.object({
  storedAt: z.number().int().nonnegative().safe(),
  response: communityMapResponseSchema
})
type CacheEntry = z.infer<typeof cacheEntrySchema>
const memoryCache = new Map<string, CacheEntry>()

function cacheKey(country?: string): string {
  return `godothub:community-map:v1:${country ?? 'world'}`
}

export function getCommunityMapCache(country?: string): CacheEntry | null {
  const key = cacheKey(country)
  const memory = memoryCache.get(key)
  if (memory) return memory
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed = cacheEntrySchema.safeParse(JSON.parse(raw))
    if (!parsed.success) return null
    const entry = parsed.data
    if (
      entry.response.country !== country ||
      (country && entry.response.subdivisions === undefined)
    )
      return null
    memoryCache.set(key, entry)
    return entry
  } catch {
    // 存储不可用或缓存损坏时，按无缓存处理
    return null
  }
}

export function setCommunityMapCache(response: CommunityMapResponse, country?: string): void {
  const key = cacheKey(country)
  const entry: CacheEntry = { storedAt: Date.now(), response }
  memoryCache.set(key, entry)
  try {
    localStorage.setItem(key, JSON.stringify(entry))
  } catch {
    // 持久化失败仍保留本次会话缓存，不影响成功响应的显示
  }
}

export function getCommunityMapCacheExpiresAt(country?: string): number {
  const cached = getCommunityMapCache(country)
  return cached ? cached.storedAt + COMMUNITY_MAP_CACHE_TTL : 0
}
