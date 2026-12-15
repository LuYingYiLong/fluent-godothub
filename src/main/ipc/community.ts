import { ipcMain } from 'electron'
import { z } from 'zod'
import {
  communityMediaIdSchema,
  communityMediaUploadRequestSchema,
  communityMediaVariantNameSchema,
  createWorkRatingRequestSchema,
  workRatingIdSchema
} from '@shared/godothub/community'
import {
  createMediaUpload,
  createWorkRating,
  deleteWorkRating,
  finalizeMediaUpload,
  getCommunityMedia,
  getCommunityMediaVariantAccess
} from '../community'
import type { MainIpcContext } from './context'

export function registerCommunityIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender, handleAuthenticatedApiRequest } = context

  ipcMain.handle('community:create-work-rating', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      createWorkRating(createWorkRatingRequestSchema.parse(input))
    )
  })

  ipcMain.handle('community:delete-work-rating', (event, ratingId: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      deleteWorkRating(workRatingIdSchema.parse(ratingId))
    )
  })

  ipcMain.handle('community:create-media-upload', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      createMediaUpload(communityMediaUploadRequestSchema.parse(input))
    )
  })

  ipcMain.handle('community:finalize-media-upload', (event, uploadId: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      finalizeMediaUpload(communityMediaIdSchema.parse(uploadId))
    )
  })

  ipcMain.handle('community:get-media', (event, mediaId: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      getCommunityMedia(communityMediaIdSchema.parse(mediaId))
    )
  })

  ipcMain.handle('community:get-media-variant-access', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const { mediaId, variant } = z
      .object({
        mediaId: communityMediaIdSchema,
        variant: communityMediaVariantNameSchema
      })
      .parse(input)
    return handleAuthenticatedApiRequest(() => getCommunityMediaVariantAccess(mediaId, variant))
  })
}
