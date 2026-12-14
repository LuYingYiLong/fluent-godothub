import { app, BrowserWindow, ipcMain, nativeTheme, dialog } from 'electron'
import log from 'electron-log/main'
import { resolve, join } from 'path'
import { pathToFileURL } from 'url'
import { release } from 'node:os'
import { shouldPreferFluentIcons } from '@shared/platform'
import type { PlatformInfo } from '@shared/platform'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { z } from 'zod'
import axios from 'axios'
import icon from '../../resources/icon.png?asset'
import {
  clearAuthSession,
  getAuthRevision,
  getAuthStatus,
  restoreAuthSession,
  saveAuthSession
} from './auth/session'
import { loginWithPhone, refreshUserRecord, requestPhoneLoginCode } from './auth/godothub'
import { getPlaySession, getWorkPlayAccess, purchaseWork, sendWorkHeartbeat } from './play'
import { getUserAccess } from './auth/access'
import { startOnlineHeartbeat, stopOnlineHeartbeat } from './auth/online-heartbeat'
import {
  getLikeBookmarkState,
  setLiked,
  setBookmarked,
  getUserWorks,
  getWorkRatings,
  getWorkDetails,
  getWorkReleases,
  getWorkDownloadVersions,
  getCatalogWorkDetails,
  getCatalogWorkVersions
} from './works'
import { workDetailsRequestSchema } from '@shared/godothub-work-details'
import { catalogWorkRequestSchema } from '@shared/godot-catalog'
import { engineCatalogRequestSchema, engineDownloadUrlRequestSchema } from '@shared/godot-engine'
import { userWorksOptionsSchema } from '@shared/godothub-works'
import {
  authorWorksOptionsSchema,
  catalogFeedOptionsSchema,
  publicUserIdentifierSchema,
  workRatingsOptionsSchema
} from '@shared/godothub-public'
import { communityMapRequestSchema } from '@shared/godothub-community-map'
import { getCatalogFeed } from './catalog'
import { getAuthorWorks, getPublicUser } from './profiles'
import { cancelCommunityMapRequest, getCommunityMap } from './community-map'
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
} from './work-upload'
import {
  saveWorkSubmissionRequestSchema,
  workVersionHistoryOptionsSchema,
  workStoreIdentifierRequestSchema,
  workUploadAssetIpcRequestSchema
} from '@shared/godothub-work-submission'
import { getMyMedals } from './medals'
import { getDownloadUrl, getEngineCatalog } from './engine'
import { dailyCheckIn, getCheckInStatus } from './check-in'
import { getUserWallet } from './wallet'
import { createRechargeOrder, getRechargeOrder, getRechargeProducts } from './payments'
import {
  createRechargeOrderRequestSchema,
  getRechargeOrderRequestSchema
} from '@shared/godothub-payments'
import { getTaskRewards } from './task-rewards'
import { getLeaderboard } from './leaderboards'
import { leaderboardKindSchema } from '@shared/godothub-leaderboards'
import { sendCreatorTip } from './creator-tips'
import { creatorTipRequestSchema } from '@shared/godothub-creator-tips'
import { getUserAccountSecurity } from './account-security'
import { createApiKey, listApiKeys, revokeApiKey } from './api-keys'
import { apiKeyIdSchema, createApiKeyRequestSchema } from '@shared/godothub-api-keys'
import { getAccountStoreIdentifier } from './account'
import { getSystemMessages } from './system-messages'
import {
  startEngagementSummary,
  refreshEngagementSummary,
  getEngagementSnapshot,
  onEngagementChanged,
  clearEngagementSession
} from './engagement'
import {
  getUserShippingAddresses,
  getShippingRegions,
  createShippingAddress,
  updateShippingAddress,
  deleteShippingAddress,
  setDefaultShippingAddress
} from './shipping'
import {
  saveShippingAddressRequestSchema,
  shippingAddressIdSchema,
  updateShippingAddressRequestSchema
} from '@shared/godothub-shipping'
import { workPlayOptionsSchema, workPurchaseOptionsSchema } from '@shared/godothub-play'
import { loadSettings, saveSettings, validateDownloadDirectory } from './settings'
import { appSettingsSchema, type AppSettings } from '@shared/settings'
import { godotHubLocaleSchema } from '@shared/locale'
import { clearWebPages, setupWebPageIpc } from './web-page'
import { openExternalUrl, openRendererLink } from './web-links'
import {
  initializeDownloads,
  setupDownloadIpc,
  shutdownDownloads,
  applyDownloadSettings
} from './downloads/ipc'

let loginWindow: BrowserWindow | null = null
let mainWindow: BrowserWindow | null = null
let expiredAuthTransition: Promise<void> | null = null

log.initialize()

function handleExpiredAuthSession(expectedRevision: number): Promise<void> {
  if (expiredAuthTransition) return expiredAuthTransition

  expiredAuthTransition = (async () => {
    // 401 可能来自旧请求；账号已经切换时不能清除新会话
    if (getAuthRevision() !== expectedRevision || !getAuthStatus().isAuthenticated) return

    stopOnlineHeartbeat()
    clearEngagementSession()
    await clearAuthSession()
    await clearWebPages()

    const previousMainWindow = mainWindow
    createLoginWindow(() => {
      if (previousMainWindow && !previousMainWindow.isDestroyed()) previousMainWindow.close()
    })
  })().finally(() => {
    expiredAuthTransition = null
  })

  return expiredAuthTransition
}

async function handleAuthenticatedApiRequest<T>(request: () => Promise<T>): Promise<T> {
  const authRevision = getAuthRevision()
  try {
    return await request()
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      await handleExpiredAuthSession(authRevision)
    }
    throw error
  }
}

function getTitleBarOverlay(): Electron.TitleBarOverlay {
  return {
    color: '#ffffff00',
    symbolColor: nativeTheme.shouldUseDarkColors ? '#ffffff' : '#000000'
  }
}

function updateTitleBarOverlays(): void {
  if (process.platform !== 'win32' && process.platform !== 'linux') return

  const overlay = getTitleBarOverlay()
  for (const window of [mainWindow, loginWindow]) {
    if (window && !window.isDestroyed()) window.setTitleBarOverlay(overlay)
  }
}

function applyWindowTheme(theme: AppSettings['appearance']['theme']): void {
  nativeTheme.themeSource = theme
  updateTitleBarOverlays()
}

const loginCredentialsSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{6,20}$/),
  code: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/)
})

const requestCodeSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{6,20}$/),
  captchaVerifyParam: z
    .string()
    .min(1)
    .max(12_000)
    .refine((value) => value.trim().length > 0)
})

const workIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)

const workStateRequestSchema = z.object({
  workId: workIdSchema,
  locale: godotHubLocaleSchema.default('en')
})

const workLikedRequestSchema = z.object({ workId: workIdSchema, liked: z.boolean() })
const workBookmarkedRequestSchema = z.object({ workId: workIdSchema, bookmarked: z.boolean() })

function isTrustedRendererUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl)
    if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
      return url.origin === new URL(process.env['ELECTRON_RENDERER_URL']).origin
    }

    const expectedUrl = pathToFileURL(resolve(__dirname, '../renderer/index.html'))
    return url.protocol === 'file:' && url.pathname === expectedUrl.pathname
  } catch {
    return false
  }
}

function assertTrustedIpcSender(event: Electron.IpcMainInvokeEvent): void {
  const frame = event.senderFrame
  if (!frame || frame !== event.sender.mainFrame || !isTrustedRendererUrl(frame.url)) {
    throw new Error('Untrusted IPC sender')
  }
}

function getRendererUrl(initialRoute: 'login' | 'home'): string {
  const rendererUrl =
    is.dev && process.env['ELECTRON_RENDERER_URL']
      ? new URL(process.env['ELECTRON_RENDERER_URL'])
      : pathToFileURL(resolve(__dirname, '../renderer/index.html'))
  rendererUrl.hash = `/${initialRoute}`
  return rendererUrl.href
}

function attachRendererWindowHandlers(window: BrowserWindow): void {
  function openLink(url: string): void {
    if (window === mainWindow) openRendererLink(window, url)
    else openExternalUrl(url)
  }
  window.webContents.setWindowOpenHandler(({ url }) => {
    openLink(url)
    return { action: 'deny' }
  })
  window.webContents.on('will-navigate', (event, url) => {
    if (!isTrustedRendererUrl(url)) {
      event.preventDefault()
      openLink(url)
    }
  })
}

function loadRenderer(window: BrowserWindow, initialRoute: 'login' | 'home'): void {
  void window.loadURL(getRendererUrl(initialRoute)).catch((error) => {
    console.error(`Failed to load the ${initialRoute} renderer`, error)
  })
}

function showExistingWindow(window: BrowserWindow, onReady?: () => void): BrowserWindow {
  if (window.isVisible()) {
    window.focus()
    onReady?.()
  } else {
    window.once('ready-to-show', () => {
      window.show()
      onReady?.()
    })
  }
  return window
}

function createLoginWindow(onReady?: () => void): BrowserWindow {
  if (loginWindow && !loginWindow.isDestroyed()) return showExistingWindow(loginWindow, onReady)

  const window = new BrowserWindow({
    width: 520,
    height: 660,
    minWidth: 460,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: getTitleBarOverlay()
  })

  loginWindow = window
  window.once('ready-to-show', () => {
    window.show()
    onReady?.()
  })
  window.on('closed', () => {
    if (loginWindow === window) loginWindow = null
  })
  attachRendererWindowHandlers(window)
  loadRenderer(window, 'login')
  return window
}

function createMainWindow(onReady?: () => void): BrowserWindow {
  if (mainWindow && !mainWindow.isDestroyed()) return showExistingWindow(mainWindow, onReady)

  const window = new BrowserWindow({
    width: 1280,
    height: 750,
    minWidth: 760,
    minHeight: 600,
    show: false,
    title: 'GodotHub',
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    },
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      ...getTitleBarOverlay(),
      height: 40
    }
  })

  mainWindow = window
  window.once('ready-to-show', () => {
    window.show()
    onReady?.()
  })
  window.on('closed', () => {
    if (mainWindow === window) mainWindow = null
  })
  attachRendererWindowHandlers(window)
  loadRenderer(window, 'home')
  return window
}

function focusActiveWindow(): void {
  const activeWindow =
    [mainWindow, loginWindow].find(
      (window) => window && !window.isDestroyed() && window.isVisible()
    ) ??
    mainWindow ??
    loginWindow
  if (!activeWindow || activeWindow.isDestroyed()) return
  if (activeWindow.isMinimized()) activeWindow.restore()
  activeWindow.focus()
}

function setupIpcHandlers(): void {
  setupWebPageIpc(assertTrustedIpcSender, () => mainWindow, openExternalUrl, openRendererLink)
  setupDownloadIpc(assertTrustedIpcSender, isTrustedRendererUrl)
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

  ipcMain.handle('engine:get-catalog', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const { force } = engineCatalogRequestSchema.parse(params ?? {})
    return getEngineCatalog(force)
  })

  ipcMain.handle('engine:get-download-url', (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const request = engineDownloadUrlRequestSchema.parse(params)
    return getDownloadUrl(request)
  })

  ipcMain.handle('wallet:get-info', (event) => {
    assertTrustedIpcSender(event)
    return getUserWallet()
  })

  ipcMain.handle('payments:get-recharge-products', (event) => {
    assertTrustedIpcSender(event)
    return getRechargeProducts()
  })

  ipcMain.handle('payments:create-recharge-order', (event, request: unknown) => {
    assertTrustedIpcSender(event)
    const parsedRequest = createRechargeOrderRequestSchema.parse(request)
    return createRechargeOrder(parsedRequest)
  })

  ipcMain.handle('payments:get-recharge-order', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = getRechargeOrderRequestSchema.parse(input)
    return getRechargeOrder(request)
  })

  ipcMain.handle('creator-tips:send', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = creatorTipRequestSchema.parse(input)
    return handleAuthenticatedApiRequest(() => sendCreatorTip(request))
  })

  ipcMain.handle('account-security:get-info', (event) => {
    assertTrustedIpcSender(event)
    return getUserAccountSecurity()
  })

  ipcMain.handle('api-keys:list', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => listApiKeys())
  })

  ipcMain.handle('api-keys:create', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = createApiKeyRequestSchema.parse(input)
    return handleAuthenticatedApiRequest(() => createApiKey(request))
  })

  ipcMain.handle('api-keys:revoke', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const id = apiKeyIdSchema.parse(input)
    return handleAuthenticatedApiRequest(() => revokeApiKey(id))
  })

  ipcMain.handle('account:get-store-identifier', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getAccountStoreIdentifier())
  })

  ipcMain.handle('system-messages:get-list', (event) => {
    assertTrustedIpcSender(event)
    return getSystemMessages()
  })

  onEngagementChanged((snapshot) => {
    for (const window of BrowserWindow.getAllWindows()) {
      const contents = window.webContents
      if (!contents.isDestroyed() && isTrustedRendererUrl(contents.getURL())) {
        contents.send('engagement:changed', snapshot)
      }
    }
  })
  ipcMain.handle('engagement:get-snapshot', (event) => {
    assertTrustedIpcSender(event)
    startEngagementSummary()
    return getEngagementSnapshot()
  })
  ipcMain.handle('engagement:refresh-summary', (event) => {
    assertTrustedIpcSender(event)
    return refreshEngagementSummary()
  })

  ipcMain.handle('shipping:get-addresses', (event) => {
    assertTrustedIpcSender(event)
    return getUserShippingAddresses()
  })

  ipcMain.handle('shipping:get-regions', (event) => {
    assertTrustedIpcSender(event)
    return getShippingRegions()
  })

  ipcMain.handle('shipping:create-address', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return createShippingAddress(saveShippingAddressRequestSchema.parse(input))
  })

  ipcMain.handle('shipping:update-address', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const { id, address } = updateShippingAddressRequestSchema.parse(input)
    return updateShippingAddress(id, address)
  })

  ipcMain.handle('shipping:delete-address', (event, id: unknown) => {
    assertTrustedIpcSender(event)
    return deleteShippingAddress(shippingAddressIdSchema.parse(id))
  })

  ipcMain.handle('shipping:set-default-address', (event, id: unknown) => {
    assertTrustedIpcSender(event)
    return setDefaultShippingAddress(shippingAddressIdSchema.parse(id))
  })

  ipcMain.handle('check-in:get-status', (event) => {
    assertTrustedIpcSender(event)
    return getCheckInStatus()
  })

  ipcMain.handle('check-in:daily-check-in', (event) => {
    assertTrustedIpcSender(event)
    return dailyCheckIn()
  })

  ipcMain.handle('app:get-platform-info', (event): PlatformInfo => {
    assertTrustedIpcSender(event)
    const systemVersion = release()
    return {
      platform: process.platform,
      arch: process.arch,
      systemVersion,
      preferFluentIcons: shouldPreferFluentIcons(process.platform, systemVersion)
    }
  })

  ipcMain.handle('medals:get-mine', (event) => {
    assertTrustedIpcSender(event)
    return getMyMedals()
  })

  ipcMain.handle('task-rewards:get-list', (event) => {
    assertTrustedIpcSender(event)
    return getTaskRewards()
  })

  ipcMain.handle('leaderboards:get', (event, kind: unknown) => {
    assertTrustedIpcSender(event)
    return getLeaderboard(leaderboardKindSchema.parse(kind))
  })

  ipcMain.handle('work:get-user-works', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getUserWorks(userWorksOptionsSchema.parse(options ?? {}))
  })

  ipcMain.handle('work:get-ratings', (event, options: unknown) => {
    assertTrustedIpcSender(event)
    return getWorkRatings(workRatingsOptionsSchema.parse(options))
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

  ipcMain.handle('community-map:get', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const { country, requestId } = communityMapRequestSchema.parse(input)
    return getCommunityMap(country, requestId)
  })

  ipcMain.handle('community-map:cancel', (event, requestId: unknown) => {
    assertTrustedIpcSender(event)
    cancelCommunityMapRequest(z.string().min(1).max(100).parse(requestId))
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
    const request = workStoreIdentifierRequestSchema.parse(input)
    return handleAuthenticatedApiRequest(() => setWorkStoreIdentifier(request))
  })

  ipcMain.handle('work-upload:upload-asset', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = workUploadAssetIpcRequestSchema.parse(input)
    return handleAuthenticatedApiRequest(() => uploadWorkSubmissionAsset(request))
  })

  ipcMain.handle('work-upload:save-draft', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const request = saveWorkSubmissionRequestSchema.parse(input)
    return handleAuthenticatedApiRequest(() => saveWorkSubmissionDraft(request))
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

  ipcMain.handle('auth:request-sms-code', async (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const parsed = requestCodeSchema.safeParse(params)
    if (!parsed.success)
      return { success: false, message: 'The phone number or CAPTCHA data is incorrect' }

    return requestPhoneLoginCode(parsed.data.phone, parsed.data.captchaVerifyParam)
  })

  ipcMain.handle('auth:login', async (event, params: unknown) => {
    assertTrustedIpcSender(event)
    const parsed = loginCredentialsSchema.safeParse(params)
    if (!parsed.success)
      return {
        success: false,
        message: 'The phone number or verification code format is incorrect'
      }

    const result = await loginWithPhone(parsed.data)
    if (!result.success) return result

    try {
      await saveAuthSession(result.session.token, result.session.user)
      startEngagementSummary()
      startOnlineHeartbeat()
      const previousLoginWindow = loginWindow
      createMainWindow(() => {
        if (previousLoginWindow && !previousLoginWindow.isDestroyed()) previousLoginWindow.close()
      })
      return { success: true, user: result.session.user }
    } catch (error) {
      console.error('Failed to save the authenticated session', error)
      return {
        success: false,
        message:
          'Unable to safely save login status, please check the system credential protection feature'
      }
    }
  })

  ipcMain.handle('auth:get-status', (event) => {
    assertTrustedIpcSender(event)
    return getAuthStatus()
  })

  ipcMain.handle('auth:get-access', (event) => {
    assertTrustedIpcSender(event)
    return getUserAccess()
  })

  ipcMain.handle('auth:refresh-user-record', async (event) => {
    assertTrustedIpcSender(event)
    const authRevision = getAuthRevision()
    try {
      return await refreshUserRecord()
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await handleExpiredAuthSession(authRevision)
      }
      throw error
    }
  })

  ipcMain.handle('app:get-runtime-versions', (event) => {
    assertTrustedIpcSender(event)
    return {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node
    }
  })

  ipcMain.handle('auth:logout', async (event) => {
    assertTrustedIpcSender(event)
    stopOnlineHeartbeat()
    clearEngagementSession()
    await clearAuthSession()
    await clearWebPages()
    const previousMainWindow = mainWindow
    createLoginWindow(() => {
      if (previousMainWindow && !previousMainWindow.isDestroyed()) previousMainWindow.close()
    })
  })

  ipcMain.handle('settings.get', async (event) => {
    assertTrustedIpcSender(event)
    return await loadSettings()
  })

  ipcMain.handle('settings.get-system-languages', (event) => {
    assertTrustedIpcSender(event)
    return app.getPreferredSystemLanguages()
  })

  ipcMain.handle('settings.save', async (event, settings: unknown) => {
    assertTrustedIpcSender(event)
    const validated = appSettingsSchema.parse(settings)
    const saved = await saveSettings(validated)
    applyDownloadSettings(saved.downloads)
    applyWindowTheme(saved.appearance.theme)
    return saved
  })

  ipcMain.handle('settings.choose-download-directory', async (event) => {
    assertTrustedIpcSender(event)
    const saved = await loadSettings()
    const options: Electron.OpenDialogOptions = {
      defaultPath: saved.downloads.directory,
      properties: ['openDirectory']
    }
    if (process.platform === 'darwin') options.properties?.push('createDirectory')
    const window = BrowserWindow.fromWebContents(event.sender)
    const result = window
      ? await dialog.showOpenDialog(window, options)
      : await dialog.showOpenDialog(options)
    const directory = result.filePaths[0]
    if (result.canceled || !directory) return null
    await validateDownloadDirectory(directory)
    return directory
  })
}

const hasSingleInstanceLock = app.requestSingleInstanceLock()
if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', focusActiveWindow)

  app.whenReady().then(async () => {
    electronApp.setAppUserModelId('com.electron')
    app.on('browser-window-created', (_, window) => {
      optimizer.watchWindowShortcuts(window)
    })

    nativeTheme.on('updated', updateTitleBarOverlays)
    try {
      const settings = await loadSettings()
      applyWindowTheme(settings.appearance.theme)
    } catch (error) {
      console.error('Failed to load the native window theme', error)
      applyWindowTheme('system')
    }

    try {
      await initializeDownloads()
    } catch (error) {
      console.error('Failed to initialize download tasks', error)
    }
    setupIpcHandlers()
    try {
      await restoreAuthSession()
    } catch (error) {
      console.error('Failed to restore the auth session', error)
      try {
        await clearAuthSession()
      } catch (clearError) {
        console.error('Failed to clear the invalid auth session', clearError)
      }
    }

    if (getAuthStatus().isAuthenticated) {
      startEngagementSummary()
      startOnlineHeartbeat()
      createMainWindow()
    } else createLoginWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length !== 0) return
      if (getAuthStatus().isAuthenticated) {
        startEngagementSummary()
        startOnlineHeartbeat()
        createMainWindow()
      } else createLoginWindow()
    })
  })
}

app.on('window-all-closed', () => {
  stopOnlineHeartbeat()
  if (process.platform !== 'darwin') app.quit()
})

let downloadsFlushed = false
let downloadShutdown: Promise<void> | undefined
app.on('before-quit', (event) => {
  stopOnlineHeartbeat()
  if (downloadsFlushed) return
  event.preventDefault()
  downloadShutdown ??= Promise.all([shutdownDownloads(), clearWebPages()])
    .then(() => undefined)
    .catch((error: unknown) =>
      console.error('Failed to save download tasks before quitting', error)
    )
    .finally(() => {
      downloadsFlushed = true
      app.quit()
    })
})
