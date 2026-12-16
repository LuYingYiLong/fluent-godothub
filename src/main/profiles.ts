import axios from 'axios'
import {
  authorWorksOptionsSchema,
  authorWorksResponseSchema,
  publicUserRatingsOptionsSchema,
  publicUserRatingsResponseSchema,
  publicProfileIdentitySchema,
  publicUserIdentifierSchema,
  publicUserResponseSchema
} from '@shared/godothub/public'
import type {
  AuthorWorksOptions,
  AuthorWorksResponse,
  PublicUserRatingsOptions,
  PublicUserRatingsResponse,
  PublicUserIdentifier,
  PublicUserResponse
} from '@shared/godothub/public'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getPublicUser(input: PublicUserIdentifier): Promise<PublicUserResponse> {
  const identifier = publicUserIdentifierSchema.parse(input)
  const value = String(identifier).trim()
  let numberId = value
  if (!/^\d+$/.test(value)) {
    const { data } = await api.get<unknown>(`/api/store/profiles/${encodeURIComponent(value)}`)
    numberId = String(publicProfileIdentitySchema.parse(data).numberId)
  }

  const { data } = await api.get<unknown>(`/api/public/users/${encodeURIComponent(numberId)}`)
  return publicUserResponseSchema.parse(data)
}

export async function getAuthorWorks(input: AuthorWorksOptions): Promise<AuthorWorksResponse> {
  const options = authorWorksOptionsSchema.parse(input)
  const { data } = await api.get<unknown>('/api/public/works/feed', {
    params: {
      authorNumberId: options.authorNumberId,
      locale: options.locale === 'en' ? undefined : options.locale,
      limit: options.limit,
      cursor: options.cursor,
      sortBy: 'latest_published'
    }
  })

  return authorWorksResponseSchema.parse(data)
}

export async function getPublicUserRatings(
  input: PublicUserRatingsOptions
): Promise<PublicUserRatingsResponse> {
  const options = publicUserRatingsOptionsSchema.parse(input)
  const { data } = await api.get<unknown>(
    `/api/public/community/users/${encodeURIComponent(options.userId)}/ratings`,
    {
      params: {
        locale: options.locale === 'en' ? undefined : options.locale,
        cursor: options.cursor || undefined
      }
    }
  )

  return publicUserRatingsResponseSchema.parse(data)
}
