import type {
  CatalogWorkDetailsResponse,
  CatalogWorkVersionsResponse,
  CommercialAccess,
  WorkCategory,
  WorkDetailsResponse
} from '../types/godothub'
import { getGodothubAuthorImageUrl, getGodothubWorkImageUrl, supportsWebRuntime } from './utils'

export interface WorkDetailsModel {
  source: 'godothub' | 'godot'
  id: string
  canonicalPath: string
  category: WorkCategory
  title: string
  summary: string
  description: string
  images: { url: string }[]
  author: {
    name: string
    identifier: string | null
    numberId: number | null
    avatarUrl: string | null
  }
  publishedAt: string
  updatedAt: string
  version: string | null
  versionUpdatedAt: string | null
  updateNote: string | null
  packageSizeBytes: number | null
  publicGameAccess: boolean
  commercialAccess: CommercialAccess | null
  compatibility: { min: string | null; max: string | null }
  license: { name: string; url: string | null } | null
  stats: {
    views: number
    downloads: number
    heatScore: number
    averageRating: number
    ratingCount: number
  }
  capabilities: {
    webRuntime: boolean
    download: boolean
    social: boolean
    reviews: boolean
    support: boolean
    update: boolean
    versions: boolean
  }
}

function toOptionalSize(value: number): number | null {
  return Number.isFinite(value) && value >= 0 ? value : null
}

function toHttpUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

export function toGodothubWorkDetails(work: WorkDetailsResponse): WorkDetailsModel {
  return {
    source: 'godothub',
    id: work.id,
    canonicalPath: work.canonicalPath,
    category: work.category,
    title: work.title,
    summary: work.short_description,
    description: work.description,
    images: [...new Set([work.cover_image, ...work.screenshots].filter(Boolean))].map((image) => ({
      url: getGodothubWorkImageUrl(work.id, image)
    })),
    author: {
      name: work.author_name,
      identifier: work.userIdentifier || null,
      numberId: work.author_number_id,
      avatarUrl: work.author_avatar
        ? getGodothubAuthorImageUrl(work.author_id, work.author_avatar)
        : null
    },
    publishedAt: work.published_at,
    updatedAt: work.updated,
    version: work.version || null,
    versionUpdatedAt: work.version_updated_at || null,
    updateNote: work.update_note || null,
    packageSizeBytes: work.package_size.trim() ? toOptionalSize(Number(work.package_size)) : null,
    publicGameAccess: work.public_game_access === true,
    commercialAccess: work.commercial_access,
    compatibility: {
      min: work.compatibility_range?.min?.trim() || null,
      max: work.compatibility_range?.max?.trim() || null
    },
    license: null,
    stats: {
      views: work.view_count,
      downloads: work.download_count,
      heatScore: work.heat_score,
      averageRating: work.average_rating,
      ratingCount: work.rating_count
    },
    capabilities: {
      webRuntime: work.status === 'approved' && supportsWebRuntime(work),
      download:
        work.commercial_access.purchase_required !== true &&
        work.package_manifest.some(
          (item) => !item.targets.some((target) => target.platform.toLowerCase() === 'web')
        ),
      social: true,
      reviews: true,
      support: true,
      update: work.can_update,
      versions: true
    }
  }
}

export function toCatalogWorkDetails(
  work: CatalogWorkDetailsResponse,
  response?: CatalogWorkVersionsResponse
): WorkDetailsModel {
  const versions = response?.versions ?? []
  const version =
    versions.find((item) => item.default) ?? versions.find((item) => item.stable) ?? versions[0]
  // 多个下载选项可能是不同构建，不能相加后当成单个安装包的大小
  const download = version?.downloadOptions.length === 1 ? version.downloadOptions[0] : null
  const cover = work.coverUrl || work.fallbackCoverUrl || work.coverSourceUrl

  return {
    source: 'godot',
    id: work.id,
    canonicalPath: work.canonicalPath,
    category: work.category,
    title: work.title,
    summary: work.summary,
    description: work.markdown,
    images: [...new Set([cover, ...work.media].filter(Boolean))].map((url) => ({ url })),
    author: {
      name: work.publisherName,
      identifier: null,
      numberId: null,
      avatarUrl: null
    },
    publishedAt: work.publishedAt,
    updatedAt: work.updatedAt,
    version: version?.version || null,
    versionUpdatedAt: version?.publishedAt || null,
    updateNote: version?.markdown || null,
    packageSizeBytes: download ? toOptionalSize(download.sizeBytes) : null,
    publicGameAccess: false,
    commercialAccess: null,
    compatibility: {
      min: version?.minGodot.trim() || null,
      max: version?.maxGodot.trim() || null
    },
    license: work.license ? { name: work.license, url: toHttpUrl(work.licenseUrl) } : null,
    stats: {
      views: work.stats.viewCount,
      downloads: work.stats.downloadCount,
      heatScore: work.stats.heatScore,
      averageRating:
        work.stats.averageRating ||
        (work.stats.ratingCount > 0 ? work.stats.ratingSum / work.stats.ratingCount : 0),
      ratingCount: work.stats.ratingCount
    },
    capabilities: {
      webRuntime: false,
      download: work.capabilities.download,
      social: work.capabilities.social,
      reviews: false,
      support: false,
      update: false,
      versions: work.capabilities.versions
    }
  }
}
