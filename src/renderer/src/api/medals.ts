import type { MyMedalsResponse } from '../../../shared/godothub-medals'
import axios from 'axios'
import {
  medalOwnerIdSchema,
  collectMedalPages,
  joinProfileMedals,
  medalPageOptionsSchema,
  medalsResponseSchema,
  userMedalsResponseSchema
} from '@renderer/types/medals'
import type {
  MedalPageOptions,
  MedalsResponse,
  UserMedalsResponse,
  ProfileMedal
} from '@renderer/types/medals'

export async function getMedals(options: MedalPageOptions = {}): Promise<MedalsResponse> {
  const { data } = await axios.get<unknown>('/api/collections/medals/records', {
    params: {
      ...medalPageOptionsSchema.parse(options),
      skipTotal: 1,
      fields: 'id,collectionId,collectionName,icon,name,description,acquisition_method',
      sort: '-created,id'
    }
  })
  return medalsResponseSchema.parse(data)
}

export async function getUserMedals(
  ownerId: string,
  options: MedalPageOptions = {}
): Promise<UserMedalsResponse> {
  const owner = medalOwnerIdSchema.parse(ownerId)
  const { data } = await axios.get<unknown>('/api/collections/user_medals/records', {
    params: {
      ...medalPageOptionsSchema.parse(options),
      skipTotal: 1,
      fields: 'medal,created',
      filter: `owner = '${owner}'`
    }
  })
  return userMedalsResponseSchema.parse(data)
}

export async function getProfileMedals(ownerId: string): Promise<ProfileMedal[]> {
  const owner = medalOwnerIdSchema.parse(ownerId)
  const [catalog, records] = await Promise.all([
    collectMedalPages((page) => getMedals({ page })),
    collectMedalPages((page) => getUserMedals(owner, { page }))
  ])
  return joinProfileMedals(catalog, records)
}

export async function getMyMedals(): Promise<MyMedalsResponse> {
  return window.api.medals.getMyMedals()
}
