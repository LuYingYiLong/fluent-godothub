import type { CatalogFeedItem, WorkCardData } from '../types/godothub'
import { getGodothubWorkImageUrl } from './utils'

export type WorkCardPublicationState = 'unpublishedDraft' | 'draftUpdate' | 'updateUnderReview'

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
  publicationState?: WorkCardPublicationState
}

function resolveGodothubUrl(url?: string): string {
  if (!url) return ''

  try {
    return new URL(url, 'https://godothub.com').toString()
  } catch {
    return ''
  }
}

export function toGodothubWorkCard(work: WorkCardData): WorkCardModel {
  const coverImageUrl = work.cover_image ? getGodothubWorkImageUrl(work.id, work.cover_image) : ''
  const coverAssetUrl = resolveGodothubUrl(work.cover_url)
  const isUnpublishedDraft = work.status === 'draft' && !work.published_at
  const coverUrl = isUnpublishedDraft
    ? coverAssetUrl || coverImageUrl
    : coverImageUrl || coverAssetUrl
  const publicationState: WorkCardPublicationState | undefined = isUnpublishedDraft
    ? 'unpublishedDraft'
    : work.status === 'approved' && work.submission_state === 'draft'
      ? 'draftUpdate'
      : work.status === 'approved' &&
          (work.submission_state === 'submitted' || work.submission_state === 'publishing')
        ? 'updateUnderReview'
        : undefined

  return {
    source: 'godothub',
    id: work.id,
    canonicalPath: work.canonicalPath,
    title: work.title,
    summary: work.short_description,
    coverUrl,
    fallbackCoverUrl: (coverUrl === coverAssetUrl ? coverImageUrl : coverAssetUrl) || undefined,
    authorName: work.author_name,
    version: work.version,
    publicationState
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
