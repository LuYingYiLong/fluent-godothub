import axios from 'axios'
import {
  communityMapRequestSchema,
  communityMapResponseSchema
} from '@shared/godothub-community-map'
import type { CommunityMapResponse } from '@shared/godothub-community-map'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

const requests = new Map<string, AbortController>()

export async function getCommunityMap(
  country: string | undefined,
  requestId: string
): Promise<CommunityMapResponse> {
  const request = communityMapRequestSchema.parse({ country, requestId })
  const controller = new AbortController()
  requests.get(request.requestId)?.abort()
  requests.set(request.requestId, controller)

  try {
    const { data } = await api.get<unknown>('/api/public/community-map', {
      params: request.country ? { country: request.country } : undefined,
      signal: controller.signal
    })
    const response = communityMapResponseSchema.parse(data)
    if (response.country !== request.country || (request.country && !response.subdivisions)) {
      throw new Error('Community map country response does not match the request')
    }
    return response
  } finally {
    if (requests.get(request.requestId) === controller) requests.delete(request.requestId)
  }
}

export function cancelCommunityMapRequest(requestId: string): void {
  requests.get(requestId)?.abort()
  requests.delete(requestId)
}
