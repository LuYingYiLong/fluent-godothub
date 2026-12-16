import { ipcMain } from 'electron'
import { z } from 'zod'
import { engineCatalogRequestSchema, engineDownloadUrlRequestSchema } from '@shared/godot/engine'
import {
  authorWorksOptionsSchema,
  catalogFeedOptionsSchema,
  publicUserIdentifierSchema,
  publicUserRatingsOptionsSchema
} from '@shared/godothub/public'
import { communityMapRequestSchema } from '@shared/godothub/community-map'
import { getCatalogFeed } from '../catalog/catalog'
import { getAuthorWorks, getPublicUser, getPublicUserRatings } from '../catalog/profiles'
import { cancelCommunityMapRequest, getCommunityMap } from '../community/community-map'
import { getDownloadUrl, getEngineCatalog } from '../engine/engine'
import type { MainIpcContext } from './context'

export function registerCatalogIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender } = context

  ipcMain.handle('engine:get-catalog', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { force } = engineCatalogRequestSchema.parse(params ?? {})
    return getEngineCatalog(force)
  })

  ipcMain.handle('engine:get-download-url', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    return getDownloadUrl(engineDownloadUrlRequestSchema.parse(params))
  })

  ipcMain.handle('catalog:get-feed', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getCatalogFeed(catalogFeedOptionsSchema.parse(options))
  })

  ipcMain.handle('profiles:get-user', (event, identifier: unknown) => {
    assertTrustedIpcSender(event)
    return getPublicUser(publicUserIdentifierSchema.parse(identifier))
  })

  ipcMain.handle('profiles:get-author-works', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getAuthorWorks(authorWorksOptionsSchema.parse(options))
  })

  ipcMain.handle('profiles:get-user-ratings', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getPublicUserRatings(publicUserRatingsOptionsSchema.parse(options))
  })

  ipcMain.handle('community-map:get', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const { country, requestId } = communityMapRequestSchema.parse(input)
    return getCommunityMap(country, requestId)
  })

  ipcMain.handle('community-map:cancel', (event, requestId: unknown) => {
    assertTrustedIpcSender(event)
    cancelCommunityMapRequest(requestIdSchema.parse(requestId))
  })
}

const requestIdSchema = z.string().min(1).max(100)
