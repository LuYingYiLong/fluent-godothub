import {
  COMMUNITY_MAP_CACHE_TTL,
  getCommunityMapCache,
  setCommunityMapCache
} from '@renderer/utils/community-map-cache'
import type { CommunityMapResponse } from '@shared/godothub-community-map'

function createAbortError(): DOMException {
  return new DOMException('The operation was aborted', 'AbortError')
}

function requestCommunityMap(
  country: string | undefined,
  requestId: string,
  signal?: AbortSignal
): Promise<CommunityMapResponse> {
  if (!signal) return window.api.communityMap.get(country, requestId)

  return new Promise((resolve, reject) => {
    const onAbort = (): void => {
      void window.api.communityMap.cancel(requestId).catch(() => undefined)
      reject(createAbortError())
    }
    signal.addEventListener('abort', onAbort, { once: true })

    if (signal.aborted) {
      onAbort()
      return
    }

    void window.api.communityMap.get(country, requestId).then(
      (response) => {
        signal.removeEventListener('abort', onAbort)
        resolve(response)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      }
    )
  })
}

export async function getCommunityMap(
  country?: string,
  signal?: AbortSignal
): Promise<CommunityMapResponse> {
  if (country && !/^[A-Z]{2}$/.test(country)) throw new Error('Invalid country code')
  signal?.throwIfAborted()
  const cached = getCommunityMapCache(country)
  if (cached && cached.storedAt + COMMUNITY_MAP_CACHE_TTL > Date.now()) return cached.response

  const requestId = crypto.randomUUID()
  try {
    const response = await requestCommunityMap(country, requestId, signal)
    signal?.throwIfAborted()
    setCommunityMapCache(response, country)
    return response
  } catch (error) {
    if (signal?.aborted) throw createAbortError()
    if (cached) return cached.response
    throw error
  }
}
