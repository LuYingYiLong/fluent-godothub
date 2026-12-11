import type { CatalogFeedItem, WorkCardData } from '../types/godothub'
import { getGodothubWorkImageUrl } from './utils'

export interface WorkCardModel {
  source: 'godothub' | 'godot'
  id: string
  canonicalPath: string
  title: string
  summary: string
  coverUrl: string
  fallbackCoverUrl?: string
  authorName?: string
  version?: string
  isDraft?: boolean
}

export function toGodothubWorkCard(work: WorkCardData): WorkCardModel {
  return {
    source: 'godothub',
    id: work.id,
    canonicalPath: work.canonicalPath,
    title: work.title,
    summary: work.short_description,
    coverUrl:
      work.cover_url ||
      (work.cover_image ? getGodothubWorkImageUrl(work.id, work.cover_image) : ''),
    fallbackCoverUrl:
      work.cover_url && work.cover_image
        ? getGodothubWorkImageUrl(work.id, work.cover_image)
        : undefined,
    authorName: work.author_name,
    version: work.version,
    isDraft: work.status === 'draft' || work.submission_state === 'draft'
  }
}

export function toCatalogWorkCard(item: CatalogFeedItem): WorkCardModel {
  if (item.source === 'godothub') return toGodothubWorkCard(item.work)

  return {
    source: 'godot',
    id: item.id,
    canonicalPath: item.canonicalPath,
    title: item.title,
    summary: item.summary,
    coverUrl: item.coverUrl,
    fallbackCoverUrl: item.fallbackCoverUrl
  }
}
