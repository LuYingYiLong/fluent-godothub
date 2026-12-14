import { z } from 'zod'

export const workLikedDataSchema = z.looseObject({
  liked: z.boolean()
})

export const workLikedResponseSchema = z.looseObject({
  data: workLikedDataSchema,
  request_id: z.string()
})

export const workLikeBookmarkStateSchema = z.looseObject({
  bookmarked: z.boolean(),
  communities: z.array(z.unknown()),
  like_count: z.number().int().nonnegative(),
  liked: z.boolean()
})

export const workLikeBookmarkResponseSchema = z.looseObject({
  data: workLikeBookmarkStateSchema,
  request_id: z.string()
})

export const workBookmarkedDataSchema = z.looseObject({
  bookmarked: z.boolean()
})

export const workBookmarkedResponseSchema = z.looseObject({
  data: workBookmarkedDataSchema,
  request_id: z.string()
})

export type WorkLikedData = z.infer<typeof workLikedDataSchema>
export type WorkLikedResponse = z.infer<typeof workLikedResponseSchema>
export type WorkLikeBookmarkState = z.infer<typeof workLikeBookmarkStateSchema>
export type WorkLikeBookmarkResponse = z.infer<typeof workLikeBookmarkResponseSchema>
export type WorkBookmarkedData = z.infer<typeof workBookmarkedDataSchema>
export type WorkBookmarkedResponse = z.infer<typeof workBookmarkedResponseSchema>
