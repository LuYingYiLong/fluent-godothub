import { app, BrowserWindow, nativeTheme } from 'electron'
import log from 'electron-log/main'
import { resolve, join } from 'path'
import { pathToFileURL } from 'url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import axios from 'axios'
import icon from '../../resources/icon.png?asset'
import {
  clearAuthSession,
  getAuthRevision,
  getAuthStatus,
  restoreAuthSession,
  saveAuthSession
} from './auth/session'
import { startOnlineHeartbeat, stopOnlineHeartbeat } from './auth/online-heartbeat'
import { clearEngagementSession, startEngagementSummary } from './engagement'
import { loadSettings } from './settings'
import { clearWebPages } from './web-page'
import { openExternalUrl, openRendererLink } from './web-links'
import {
  applyDownloadSettings,
  initializeDownloads,
  shutdownDownloads
} from './downloads/ipc'
import { registerMainIpcHandlers } from './ipc'
import type { AppSettings } from '@shared/app/settings'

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
  registerMainIpcHandlers({
    assertTrustedIpcSender,
    isTrustedRendererUrl,
    getMainWindow: () => mainWindow,
    openExternalUrl,
    openRendererLink,
    handleAuthenticatedApiRequest,
    handleExpiredAuthSession,
    completeLogin: async (token, user) => {
      await saveAuthSession(token, user)
      startEngagementSummary()
      startOnlineHeartbeat()
      const previousLoginWindow = loginWindow
      createMainWindow(() => {
        if (previousLoginWindow && !previousLoginWindow.isDestroyed()) previousLoginWindow.close()
      })
    },
    logout: async () => {
      stopOnlineHeartbeat()
      clearEngagementSession()
      await clearAuthSession()
      await clearWebPages()
      const previousMainWindow = mainWindow
      createLoginWindow(() => {
        if (previousMainWindow && !previousMainWindow.isDestroyed()) previousMainWindow.close()
      })
    },
    applySettings: (settings) => {
      applyDownloadSettings(settings.downloads)
      applyWindowTheme(settings.appearance.theme)
    }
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
