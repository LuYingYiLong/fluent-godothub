import axios from 'axios'
import {
  engineDownloadUrlRequestSchema,
  engineDownloadUrlSchema,
  engineReleasesResponseSchema,
  normalizeEngineReleases
} from '../shared/godot-engine'
import type {
  EngineCatalog,
  EngineDownloadUrl,
  EngineDownloadUrlRequest
} from '../shared/godot-engine'

const RELEASES_URL = 'https://legacy.godothub.com/api/releases.json'
const REQUEST_TIMEOUT_MS = 30_000
const CACHE_TTL_MS = 30 * 60 * 1000

const api = axios.create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' }
})

let cached: { catalog: EngineCatalog; expiresAt: number } | null = null
let pending: Promise<EngineCatalog> | null = null

/**
 * 引擎版本目录：3MB 的 releases.json 只在主进程拉取并归一化
 * 渲染进程拿到的是按版本分组后的产物列表
 */
export async function getEngineCatalog(force = false): Promise<EngineCatalog> {
  if (!force && cached && cached.expiresAt > Date.now()) return cached.catalog

  pending ??= loadEngineCatalog().finally(() => {
    pending = null
  })

  return pending
}

export function clearEngineCatalogCache(): void {
  cached = null
}

export async function getDownloadUrl(
  request: EngineDownloadUrlRequest
): Promise<EngineDownloadUrl> {
  const body = engineDownloadUrlRequestSchema.parse(request)
  const { data } = await api.post<unknown>('https://godothub.com/api/godot/download-url', body)
  return engineDownloadUrlSchema.parse(data)
}

async function loadEngineCatalog(): Promise<EngineCatalog> {
  try {
    const { data } = await api.get<unknown>(RELEASES_URL)
    const releases = normalizeEngineReleases(engineReleasesResponseSchema.parse(data))
    const catalog: EngineCatalog = {
      releases,
      latestVersion: releases[0]?.version ?? null,
      fetchedAt: new Date().toISOString()
    }

    cached = { catalog, expiresAt: Date.now() + CACHE_TTL_MS }
    return catalog
  } catch (error) {
    // 远端抖动时退回旧目录，页面至少还能显示上次抓到的版本
    if (cached) return cached.catalog
    throw error
  }
}
