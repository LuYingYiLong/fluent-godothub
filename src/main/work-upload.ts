import axios from 'axios'
import {
  developerTermsResponseSchema,
  workResourceClassificationsResponseSchema,
  workUploadTagsResponseSchema
} from '@shared/godothub-work-upload'
import type {
  DeveloperTermsResponse,
  WorkResourceClassificationsResponse,
  WorkUploadTagsResponse
} from '@shared/godothub-work-upload'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getWorkUploadTags(): Promise<WorkUploadTagsResponse> {
  const { data } = await api.get<unknown>('/api/collections/tags/records', {
    params: {
      page: 1,
      perPage: 500,
      filter: 'active != false',
      sort: 'sort_order,name'
    }
  })

  return workUploadTagsResponseSchema.parse(data)
}

export async function getWorkResourceClassifications(): Promise<WorkResourceClassificationsResponse> {
  const { data } = await api.get<unknown>('/api/collections/resource_classifications/records', {
    params: {
      page: 1,
      perPage: 300,
      sort: 'resource_type,sort_order,name'
    }
  })

  return workResourceClassificationsResponseSchema.parse(data)
}

export async function getDeveloperTerms(): Promise<DeveloperTermsResponse> {
  const { data } = await api.get<unknown>('/api/collections/terms/records', {
    params: {
      page: 1,
      perPage: 1,
      filter: "(active=true) && (title='开发者协议与内容规范')",
      sort: '-created'
    }
  })

  return developerTermsResponseSchema.parse(data)
}
