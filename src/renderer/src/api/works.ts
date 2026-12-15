import { useAppSettings } from '@renderer/composables/useAppSettings'
import type { CatalogWorkDetailsResponse, CatalogWorkVersionsResponse } from '@shared/godot/catalog'
import type {
  WorkBookmarkedData,
  WorkLikeBookmarkState,
  WorkLikedData
} from '@shared/godothub/interactions'
import type { WorkRatingsOptions, WorkRatingsResponse } from '@shared/godothub/public'
import type { WorkDetailsResponse, WorkReleasesResponse } from '@shared/godothub/work-details'
import type { WorkDownloadVersionsResponse } from '@shared/godothub/work-download'
import type { SavedWorksOptions, SavedWorksResponse } from '@shared/godothub/works'
import type { GodotHubLocale } from '@shared/app/locale'

function normalizeCanonicalPath(canonicalPath: string): string {
  return canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
}

export function getWorkDetails(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkDetailsResponse> {
  return window.api.work.getDetails(normalizeCanonicalPath(canonicalPath), locale)
}

export function getWorkReleases(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkReleasesResponse> {
  return window.api.work.getReleases(normalizeCanonicalPath(canonicalPath), locale)
}

export function getWorkDownloadVersions(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkDownloadVersionsResponse> {
  return window.api.work.getDownloadVersions(normalizeCanonicalPath(canonicalPath), locale)
}

export function getCatalogWorkDetails(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<CatalogWorkDetailsResponse> {
  return window.api.work.getCatalogDetails(normalizeCanonicalPath(canonicalPath), locale)
}

export function getCatalogWorkVersions(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<CatalogWorkVersionsResponse> {
  return window.api.work.getCatalogVersions(normalizeCanonicalPath(canonicalPath), locale)
}

export function getWorkRatings(
  workId: string,
  locale: GodotHubLocale = useAppSettings().godothubLocale.value,
  cursor?: string
): Promise<WorkRatingsResponse> {
  const options: WorkRatingsOptions = { workId, locale, cursor }
  return window.api.work.getRatings(options)
}

export function getWorkLikeBookmarkState(
  workId: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkLikeBookmarkState> {
  return window.api.work.getLikeBookmarkState(workId, locale)
}

export function setWorkLiked(workId: string, liked: boolean): Promise<WorkLikedData> {
  return window.api.work.setLiked(workId, liked)
}

export function setWorkBookmarked(
  workId: string,
  bookmarked: boolean
): Promise<WorkBookmarkedData> {
  return window.api.work.setBookmarked(workId, bookmarked)
}

export function removeSavedWork(workId: string): Promise<WorkBookmarkedData> {
  return window.api.work.setBookmarked(workId, false)
}

export function getSavedWorks(options: SavedWorksOptions = {}): Promise<SavedWorksResponse> {
  const locale = options.locale ?? useAppSettings().godothubLocale.value
  return window.api.work.getSavedWorks({ ...options, locale })
}
