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
}

export function toGodothubWorkCard(work: WorkCardData): WorkCardModel {
  return {
    source: 'godothub',
    id: work.id,
    canonicalPath: work.canonicalPath,
    title: work.title,
    summary: work.short_description,
    coverUrl: work.cover_image ? getGodothubWorkImageUrl(work.id, work.cover_image) : '',
    authorName: work.author_name,
    version: work.version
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
