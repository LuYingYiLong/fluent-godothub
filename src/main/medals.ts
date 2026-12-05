import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  medalOwnerIdSchema,
  medalsResponseSchema,
  userMedalsResponseSchema,
  collectMedalPages,
  joinProfileMedals
} from '../shared/godothub-medals'
import type { MyMedalsResponse } from '../shared/godothub-medals'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getMyMedals(): Promise<MyMedalsResponse> {
  const token = getAccessToken()
  const user = getAuthStatus().user
  if (!token || !user) throw new Error('No account is currently logged in')

  const ownerId = medalOwnerIdSchema.parse(user.id)
  const headers = { Authorization: token }
  const [catalog, records] = await Promise.all([
    collectMedalPages(async (page) => {
      const { data } = await api.get<unknown>('/api/collections/medals/records', {
        headers,
        params: {
          page,
          perPage: 1000,
          skipTotal: 1,
          fields: 'id,collectionId,collectionName,icon,name,description,acquisition_method',
          sort: '-created,id'
        }
      })
      return medalsResponseSchema.parse(data)
    }),
    collectMedalPages(async (page) => {
      const { data } = await api.get<unknown>('/api/collections/user_medals/records', {
        headers,
        params: {
          page,
          perPage: 1000,
          skipTotal: 1,
          fields: 'medal,created',
          filter: `owner = '${ownerId}'`
        }
      })
      return userMedalsResponseSchema.parse(data)
    })
  ])

  if (!getAuthStatus().isAuthenticated || getAuthStatus().user?.id !== ownerId) {
    throw new Error('The authenticated user has changed')
  }
  return { ownerId, items: joinProfileMedals(catalog, records) }
}
