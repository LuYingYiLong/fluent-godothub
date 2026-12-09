import axios from 'axios'
import { app } from 'electron'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { z, type ZodType } from 'zod'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  shippingAddressesResponseSchema,
  shippingAddressIdSchema,
  saveShippingAddressRequestSchema,
  shippingAddressMutationResponseSchema,
  shippingRegionsResponseSchema,
  type SaveShippingAddressRequest,
  type ShippingAddressMutationResponse,
  type ShippingAddressesResponse,
  type ShippingRegionsResponse
} from '../shared/godothub-shipping'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})
const ADDRESSES_ENDPOINT = '/api/user/shipping-addresses'

const REGIONS_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000
const regionsCacheSchema = z.object({
  version: z.literal(1),
  storedAt: z.number().int().nonnegative().safe(),
  response: shippingRegionsResponseSchema
})
type RegionsCache = z.infer<typeof regionsCacheSchema>

let regionsCache: RegionsCache | null = null
let regionsCacheLoaded = false
let pendingRegions: Promise<ShippingRegionsResponse> | undefined

function regionsCachePath(): string {
  return join(app.getPath('userData'), 'shipping-regions.json')
}

async function persistRegionsCache(entry: RegionsCache): Promise<void> {
  const path = regionsCachePath()
  const temporary = `${path}.tmp`
  try {
    await mkdir(dirname(path), { recursive: true })
    await writeFile(temporary, JSON.stringify(entry), 'utf8')
    await rename(temporary, path)
  } finally {
    await unlink(temporary).catch(() => undefined)
  }
}

async function requestAuthenticatedShippingResponse<T>(
  request: (headers: Record<string, string>) => Promise<{ data: unknown }>,
  schema: ZodType<T>
): Promise<T> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await request({ Authorization: token })
  const response = schema.parse(data)

  // 退出或切换账号后，不把上一账号的收货地址返回给当前页面
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }
  return response
}

export async function getUserShippingAddresses(): Promise<ShippingAddressesResponse> {
  return requestAuthenticatedShippingResponse(
    (headers) => api.get<unknown>(ADDRESSES_ENDPOINT, { headers }),
    shippingAddressesResponseSchema
  )
}

export async function createShippingAddress(
  input: SaveShippingAddressRequest
): Promise<ShippingAddressMutationResponse> {
  const address = saveShippingAddressRequestSchema.parse(input)
  return requestAuthenticatedShippingResponse(
    (headers) => api.post<unknown>(ADDRESSES_ENDPOINT, address, { headers }),
    shippingAddressMutationResponseSchema
  )
}

export async function updateShippingAddress(
  id: string,
  input: SaveShippingAddressRequest
): Promise<ShippingAddressMutationResponse> {
  const addressId = shippingAddressIdSchema.parse(id)
  const address = saveShippingAddressRequestSchema.parse(input)
  return requestAuthenticatedShippingResponse(
    (headers) =>
      api.put<unknown>(`${ADDRESSES_ENDPOINT}/${encodeURIComponent(addressId)}`, address, {
        headers
      }),
    shippingAddressMutationResponseSchema
  )
}

export async function deleteShippingAddress(id: string): Promise<ShippingAddressesResponse> {
  const addressId = shippingAddressIdSchema.parse(id)
  return requestAuthenticatedShippingResponse(
    (headers) =>
      api.delete<unknown>(`${ADDRESSES_ENDPOINT}/${encodeURIComponent(addressId)}`, { headers }),
    shippingAddressesResponseSchema
  )
}

export async function setDefaultShippingAddress(id: string): Promise<ShippingAddressesResponse> {
  const addressId = shippingAddressIdSchema.parse(id)
  return requestAuthenticatedShippingResponse(
    (headers) =>
      api.put<unknown>(
        `${ADDRESSES_ENDPOINT}/${encodeURIComponent(addressId)}/default`,
        undefined,
        {
          headers
        }
      ),
    shippingAddressesResponseSchema
  )
}

export async function getShippingRegions(): Promise<ShippingRegionsResponse> {
  // 多个窗口同时读取时，共用一次磁盘读取或网络刷新
  pendingRegions ??= loadShippingRegions().finally(() => {
    pendingRegions = undefined
  })
  return pendingRegions
}

async function loadShippingRegions(): Promise<ShippingRegionsResponse> {
  if (!regionsCacheLoaded) {
    try {
      const parsed = regionsCacheSchema.safeParse(
        JSON.parse(await readFile(regionsCachePath(), 'utf8'))
      )
      if (parsed.success) regionsCache = parsed.data
    } catch {
      // 缓存缺失、损坏或不可读时，按无缓存处理
    }
    regionsCacheLoaded = true
  }

  if (regionsCache) {
    const age = Date.now() - regionsCache.storedAt
    if (age >= 0 && age < REGIONS_CACHE_TTL_MS) return regionsCache.response
  }

  try {
    const { data } = await api.get<unknown>('/api/public/shipping-regions')
    const response = shippingRegionsResponseSchema.parse(data)
    const entry: RegionsCache = { version: 1, storedAt: Date.now(), response }
    regionsCache = entry
    try {
      await persistRegionsCache(entry)
    } catch {
      // 写盘失败仍使用新数据及会话缓存，磁盘上的旧缓存保持可用
    }
    return response
  } catch (error) {
    // 请求失败不延长有效期；即使过期也静默回退到旧数据
    if (regionsCache) return regionsCache.response
    throw error
  }
}
