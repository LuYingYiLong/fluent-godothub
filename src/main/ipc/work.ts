import { ipcMain } from 'electron'
import { z } from 'zod'
import { catalogWorkRequestSchema } from '@shared/godot/catalog'
import { workDetailsRequestSchema } from '@shared/godothub/work-details'
import { savedWorksOptionsSchema, userWorksOptionsSchema } from '@shared/godothub/works'
import { workRatingsOptionsSchema } from '@shared/godothub/public'
import {
  saveWorkSubmissionRequestSchema,
  workVersionHistoryOptionsSchema,
  workStoreIdentifierRequestSchema,
  workUploadAssetIpcRequestSchema
} from '@shared/godothub/work-submission'
import { workPlayOptionsSchema, workPurchaseOptionsSchema } from '@shared/godothub/play'
import {
  getLikeBookmarkState,
  setLiked,
  setBookmarked,
  getUserWorks,
  getSavedWorks,
  getWorkRatings,
  getWorkDetails,
  getWorkReleases,
  getWorkDownloadVersions,
  getCatalogWorkDetails,
  getCatalogWorkVersions
} from '../works/works'
import {
  createWorkSubmission,
  getDeveloperTerms,
  getWorkSubmission,
  getWorkResourceClassifications,
  getWorkStoreIdentifier,
  getWorkVersionHistory,
  getWorkUploadTags,
  saveWorkSubmissionDraft,
  setWorkStoreIdentifier,
  uploadWorkSubmissionAsset
} from '../works/work-upload'
import { getPlaySession, getWorkPlayAccess, purchaseWork, sendWorkHeartbeat } from '../works/play'
import type { MainIpcContext } from './context'

const workIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)
const workStateRequestSchema = z.object({
  workId: workIdSchema,
  locale: workDetailsRequestSchema.shape.locale.default('en')
})
const workLikedRequestSchema = z.object({ workId: workIdSchema, liked: z.boolean() })
const workBookmarkedRequestSchema = z.object({ workId: workIdSchema, bookmarked: z.boolean() })

export function registerWorkIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender, handleAuthenticatedApiRequest } = context

  ipcMain.handle('work:get-details', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = workDetailsRequestSchema.parse(params)
    return getWorkDetails(canonicalPath, locale)
  })

  ipcMain.handle('work:get-releases', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = workDetailsRequestSchema.parse(params)
    return getWorkReleases(canonicalPath, locale)
  })

  ipcMain.handle('work:get-download-versions', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = workDetailsRequestSchema.parse(params)
    return getWorkDownloadVersions(canonicalPath, locale)
  })

  ipcMain.handle('work:get-catalog-details', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = catalogWorkRequestSchema.parse(params)
    return getCatalogWorkDetails(canonicalPath, locale)
  })

  ipcMain.handle('work:get-catalog-versions', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = catalogWorkRequestSchema.parse(params)
    return getCatalogWorkVersions(canonicalPath, locale)
  })

  ipcMain.handle('work:get-user-works', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getUserWorks(userWorksOptionsSchema.parse(options ?? {}))
  })

  ipcMain.handle('work:get-saved-works', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getSavedWorks(savedWorksOptionsSchema.parse(options ?? {}))
  })

  ipcMain.handle('work:get-ratings', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getWorkRatings(workRatingsOptionsSchema.parse(options))
  })

  ipcMain.handle('work-upload:get-tags', (event) => {
    assertTrustedIpcSender(event)
    return getWorkUploadTags()
  })

  ipcMain.handle('work-upload:get-resource-classifications', (event) => {
    assertTrustedIpcSender(event)
    return getWorkResourceClassifications()
  })

  ipcMain.handle('work-upload:get-developer-terms', (event) => {
    assertTrustedIpcSender(event)
    return getDeveloperTerms()
  })

  ipcMain.handle('work-upload:create-submission', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => createWorkSubmission())
  })

  ipcMain.handle('work-upload:get-submission', (event, workId: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getWorkSubmission(workIdSchema.parse(workId)))
  })

  ipcMain.handle('work-upload:get-version-history', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = workVersionHistoryOptionsSchema.parse(input)
    return handleAuthenticatedApiRequest(() => getWorkVersionHistory(request))
  })

  ipcMain.handle('work-upload:get-store-identifier', (event, workId: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getWorkStoreIdentifier(workIdSchema.parse(workId)))
  })

  ipcMain.handle('work-upload:set-store-identifier', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      setWorkStoreIdentifier(workStoreIdentifierRequestSchema.parse(input))
    )
  })

  ipcMain.handle('work-upload:upload-asset', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      uploadWorkSubmissionAsset(workUploadAssetIpcRequestSchema.parse(input))
    )
  })

  ipcMain.handle('work-upload:save-draft', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      saveWorkSubmissionDraft(saveWorkSubmissionRequestSchema.parse(input))
    )
  })

  ipcMain.handle('work:get-like-bookmark-state', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { workId, locale } = workStateRequestSchema.parse(params)
    return getLikeBookmarkState(workId, locale)
  })

  ipcMain.handle('work:set-liked', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { workId, liked } = workLikedRequestSchema.parse(params)
    return setLiked(workId, liked)
  })

  ipcMain.handle('work:set-bookmarked', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { workId, bookmarked } = workBookmarkedRequestSchema.parse(params)
    return setBookmarked(workId, bookmarked)
  })

  ipcMain.handle('play:get-access', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale } = workDetailsRequestSchema.parse(params)
    return getWorkPlayAccess(canonicalPath, locale)
  })

  ipcMain.handle('play:purchase', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, locale, options } = workDetailsRequestSchema
      .extend({ options: workPurchaseOptionsSchema })
      .parse(params)
    return purchaseWork(canonicalPath, options, locale)
  })

  ipcMain.handle('play:get-session', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { canonicalPath, options } = z
      .object({
        canonicalPath: z
          .string()
          .max(500)
          .regex(/^\/[\p{L}\p{N}_-]+\/[\p{L}\p{N}_-]+$/u),
        options: workPlayOptionsSchema.default({ freeOnly: true })
      })
      .parse(params)
    return getPlaySession(canonicalPath, options)
  })

  ipcMain.handle('play:work-heartbeat', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { workId, sessionId } = z
      .object({
        workId: workIdSchema,
        sessionId: z.string().min(1).max(200)
      })
      .parse(params)
    return sendWorkHeartbeat(workId, sessionId)
  })
}
