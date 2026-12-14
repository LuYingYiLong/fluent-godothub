import { BrowserWindow, WebContentsView, ipcMain, session } from 'electron'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  webPageBoundsSchema,
  webPageIdSchema,
  openWebPageSchema,
  godotHubWebsiteOrigin,
  normalizeGodotHubUrl,
  type WebPageBounds,
  type WebPageState
} from '@shared/ipc/web-page'
import {
  getAccessToken,
  getAuthRevision,
  getAuthStatus,
  onAuthSessionInvalidated
} from './auth/session'
import { refreshUserRecord } from './auth/godothub'

const websiteOrigin = godotHubWebsiteOrigin
const pages = new Map<number, WebPage>()
const pendingCleanup = new Set<Promise<void>>()

interface WebPage {
  id: string
  owner: BrowserWindow
  revision: number
  bounds: WebPageBounds
  session: Electron.Session
  view: WebContentsView | null
  status: WebPageState['status']
  snapshotGeneration: number
  pointerInside: boolean
  initialized: boolean
  historyPending: boolean
  suspended: boolean
  disposed: boolean
  removeListeners: () => void
  cleanup?: Promise<void>
}

function isWebsiteUrl(rawUrl: string): boolean {
  return normalizeGodotHubUrl(rawUrl) !== null
}

function isCurrent(page: WebPage): boolean {
  return (
    !page.disposed &&
    !page.owner.isDestroyed() &&
    pages.get(page.owner.id) === page &&
    getAuthRevision() === page.revision &&
    getAuthStatus().isAuthenticated
  )
}

function assertCurrent(page: WebPage): void {
  if (!isCurrent(page)) throw new Error('The website session has changed')
}

function notifySnapshot(page: WebPage, dataUrl: string | null): void {
  if (isCurrent(page) && !page.owner.webContents.isDestroyed()) {
    page.owner.webContents.send('web-page:snapshot-changed', { id: page.id, dataUrl })
  }
}

function invalidateSnapshot(page: WebPage): void {
  page.snapshotGeneration += 1
  notifySnapshot(page, null)
}

function captureSnapshotOnLeave(page: WebPage, contents: Electron.WebContents): void {
  const generation = page.snapshotGeneration
  void contents
    .capturePage()
    .then((image) => {
      if (
        !isCurrent(page) ||
        page.view?.webContents !== contents ||
        page.status !== 'ready' ||
        page.pointerInside ||
        generation !== page.snapshotGeneration
      )
        return
      notifySnapshot(page, image.toDataURL())
    })
    .catch(() => undefined)
}

function applyBounds(page: WebPage): void {
  if (!isCurrent(page) || !page.view) return
  const [width, height] = page.owner.getContentSize()
  const zoom = page.owner.webContents.getZoomFactor()
  const x = Math.min(width, Math.round(page.bounds.x * zoom))
  const y = Math.min(height, Math.round(page.bounds.y * zoom))
  const bounds = {
    x,
    y,
    width: Math.max(0, Math.min(width - x, Math.round(page.bounds.width * zoom))),
    height: Math.max(0, Math.min(height - y, Math.round(page.bounds.height * zoom)))
  }
  page.view.setBounds(bounds)
  page.view.setVisible(
    page.status === 'ready' && !page.suspended && bounds.width > 0 && bounds.height > 0
  )
}

function publishState(page: WebPage, status: WebPageState['status']): void {
  if (!isCurrent(page)) return
  page.status = status
  applyBounds(page)
  if (!page.owner.webContents.isDestroyed()) {
    page.owner.webContents.send('web-page:state-changed', {
      id: page.id,
      status,
      canGoBack: Boolean(
        page.initialized &&
        !page.historyPending &&
        page.view &&
        !page.view.webContents.isDestroyed() &&
        page.view.webContents.navigationHistory.canGoBack()
      )
    })
  }
}

function closePage(page: WebPage): Promise<void> {
  if (page.cleanup) return page.cleanup
  page.disposed = true
  if (pages.get(page.owner.id) === page) pages.delete(page.owner.id)
  page.removeListeners()
  let closed = Promise.resolve()
  if (page.view) {
    page.view.setVisible(false)
    if (!page.owner.isDestroyed()) page.owner.contentView.removeChildView(page.view)
    // 不允许远程 beforeunload 阻止退出，也不留下后台网页继续写入认证信息
    if (!page.view.webContents.isDestroyed()) {
      closed = new Promise<void>((resolve) =>
        page.view!.webContents.once('destroyed', () => resolve())
      )
      page.view.webContents.close({ waitForBeforeUnload: false })
    }
  }
  // close 是异步的，必须等网页销毁后再清理，防止卸载事件重新写回旧认证
  const cleanup = closed
    .then(() => page.session.clearStorageData())
    .catch(() => console.warn('Could not clear the temporary website storage'))
    .finally(() => pendingCleanup.delete(cleanup))
  page.cleanup = cleanup
  pendingCleanup.add(cleanup)
  return cleanup
}

export async function clearWebPages(): Promise<void> {
  for (const page of pages.values()) void closePage(page)
  await Promise.all([...pendingCleanup])
}

async function loadPage(page: WebPage, url: string): Promise<void> {
  assertCurrent(page)
  const contents = page.view!.webContents
  let timeout: ReturnType<typeof setTimeout> | undefined
  let removeListeners = (): void => undefined
  try {
    await new Promise<void>((resolve, reject) => {
      const onLoaded = (): void => resolve()
      const onDestroyed = (): void => reject(new Error('The website session has closed'))
      const onFailed = (
        _event: Electron.Event,
        code: number,
        _description: string,
        _url: string,
        isMainFrame: boolean
      ): void => {
        // 官网的语言跳转等会中止旧导航；等待后续主文档完成，而不是把 -3 当作失败
        if (isMainFrame && code !== -3) {
          reject(Object.assign(new Error('Website loading failed'), { code }))
        }
      }
      contents.on('did-finish-load', onLoaded)
      contents.on('did-fail-load', onFailed)
      contents.once('destroyed', onDestroyed)
      removeListeners = () => {
        contents.removeListener('did-finish-load', onLoaded)
        contents.removeListener('did-fail-load', onFailed)
        contents.removeListener('destroyed', onDestroyed)
      }
      timeout = setTimeout(() => {
        reject(new Error('Website loading timed out'))
        if (!contents.isDestroyed()) contents.stop()
      }, 30_000)
      void contents.loadURL(url).catch((error: unknown) => {
        const code = (error as { code?: unknown; errno?: unknown } | null)?.code
        const errno = (error as { errno?: unknown } | null)?.errno
        if (code !== 'ERR_ABORTED' && errno !== -3) reject(error)
      })
    })
  } finally {
    clearTimeout(timeout)
    removeListeners()
  }
  assertCurrent(page)
  if (!isWebsiteUrl(contents.getURL())) throw new Error('Unexpected website origin')
}

async function openPage(
  owner: BrowserWindow,
  request: z.infer<typeof openWebPageSchema>,
  openExternal: (url: string) => void
): Promise<void> {
  if (!getAuthStatus().isAuthenticated) throw new Error('Sign in before opening the website')
  const previous = pages.get(owner.id)
  if (previous) void closePage(previous)

  // 每次打开使用新的内存分区，旧账号即使清理失败也无法被下一次打开复用
  const websiteSession = session.fromPartition(`web-page:${randomUUID()}`)
  websiteSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  websiteSession.setPermissionCheckHandler(() => false)
  const page: WebPage = {
    id: request.id,
    owner,
    revision: getAuthRevision(),
    bounds: request.bounds,
    session: websiteSession,
    view: null,
    status: 'loading',
    snapshotGeneration: 0,
    pointerInside: false,
    initialized: false,
    historyPending: false,
    suspended: false,
    disposed: false,
    removeListeners: () => undefined
  }
  pages.set(owner.id, page)
  const ownerContents = owner.webContents
  const onClosed = (): void => {
    void closePage(page)
  }
  const onNavigation = (
    event: Electron.Event<Electron.WebContentsDidStartNavigationEventParams>
  ): void => {
    if (event.isMainFrame && !event.isSameDocument) void closePage(page)
  }
  const onResize = (): void => applyBounds(page)
  owner.once('closed', onClosed)
  ownerContents.on('did-start-navigation', onNavigation)
  owner.on('resize', onResize)
  page.removeListeners = () => {
    owner.removeListener('closed', onClosed)
    ownerContents.removeListener('did-start-navigation', onNavigation)
    owner.removeListener('resize', onResize)
  }
  publishState(page, 'loading')

  try {
    const record = await refreshUserRecord()
    assertCurrent(page)
    const token = getAccessToken()
    if (!token || record.id !== getAuthStatus().user?.id) throw new Error('Account changed')

    const view = new WebContentsView({
      webPreferences: {
        session: websiteSession,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        navigateOnDragDrop: false
      }
    })
    page.view = view
    view.setVisible(false)
    view.setBorderRadius(8)
    owner.contentView.addChildView(view)
    applyBounds(page)
    const contents = view.webContents
    contents.on('before-mouse-event', (_event, mouse) => {
      if (mouse.type === 'mouseEnter') {
        page.pointerInside = true
        invalidateSnapshot(page)
      } else if (mouse.type === 'mouseLeave') {
        page.pointerInside = false
        captureSnapshotOnLeave(page, contents)
      }
    })
    contents.on('will-navigate', (event) => {
      if (!isWebsiteUrl(event.url)) {
        event.preventDefault()
        openExternal(event.url)
      }
    })
    contents.on('will-redirect', (event) => {
      if (event.isMainFrame && !isWebsiteUrl(event.url)) event.preventDefault()
    })
    contents.setWindowOpenHandler(({ url }) => {
      if (isWebsiteUrl(url)) {
        if (isCurrent(page)) void loadPage(page, url).catch(() => publishState(page, 'error'))
      } else openExternal(url)
      return { action: 'deny' }
    })
    contents.on('did-start-navigation', (event) => {
      if (page.initialized && event.isMainFrame && !event.isSameDocument) {
        invalidateSnapshot(page)
        publishState(page, 'loading')
      }
    })
    contents.on('did-finish-load', () => {
      page.historyPending = false
      if (page.initialized && page.status !== 'error') publishState(page, 'ready')
    })
    contents.on('did-navigate-in-page', (_event, _url, isMainFrame) => {
      if (page.initialized && isMainFrame) {
        page.historyPending = false
        publishState(page, 'ready')
      }
    })
    contents.on('did-fail-load', (_event, code, _description, _url, isMainFrame) => {
      if (page.initialized && isMainFrame && code !== -3) {
        page.historyPending = false
        publishState(page, 'error')
      }
    })
    contents.on('render-process-gone', () => publishState(page, 'error'))

    const url = request.url
    // 同源纯文本页不会执行官网脚本，避免登录检查在 token 写入前抢先跳转
    await loadPage(page, `${websiteOrigin}/robots.txt`)
    const authJson = JSON.stringify({ token, record })
    const initialized = await contents.executeJavaScript(`(() => {
      if (location.origin !== ${JSON.stringify(websiteOrigin)}) return false;
      localStorage.setItem('pocketbase_auth', ${JSON.stringify(authJson)});
      return true;
    })()`)
    assertCurrent(page)
    if (initialized !== true) throw new Error('Could not initialize the website session')
    await loadPage(page, url)
    // 登录初始化过程不属于用户的网页浏览历史
    contents.navigationHistory.clear()
    page.initialized = true
    publishState(page, 'ready')
  } catch {
    publishState(page, 'error')
    await closePage(page)
    // 远程地址、请求信息和认证材料不通过 IPC 错误传给本地页面
    throw new Error('Could not open the website')
  }
}

export function setupWebPageIpc(
  assertTrusted: (event: Electron.IpcMainInvokeEvent) => void,
  getMainWindow: () => BrowserWindow | null,
  openExternal: (url: string) => void,
  openLink: (owner: BrowserWindow, url: string) => void
): void {
  function getOwner(event: Electron.IpcMainInvokeEvent): BrowserWindow {
    assertTrusted(event)
    const owner = getMainWindow()
    if (!owner || owner.isDestroyed() || event.sender !== owner.webContents) {
      throw new Error('The website can only be opened in the main window')
    }
    return owner
  }

  ipcMain.handle('web-page:open', (event, input: unknown) => {
    return openPage(getOwner(event), openWebPageSchema.parse(input), openExternal)
  })
  ipcMain.handle('web-page:set-bounds', (event, input: unknown) => {
    const owner = getOwner(event)
    const { id, bounds } = z
      .object({ id: webPageIdSchema, bounds: webPageBoundsSchema })
      .parse(input)
    const page = pages.get(owner.id)
    if (page?.id !== id) return
    page.bounds = bounds
    applyBounds(page)
  })
  ipcMain.handle('web-page:capture', async (event, input: unknown): Promise<string | null> => {
    const owner = getOwner(event)
    const id = webPageIdSchema.parse(input)
    const page = pages.get(owner.id)
    if (
      !page ||
      page.id !== id ||
      !isCurrent(page) ||
      page.status !== 'ready' ||
      !page.view ||
      page.view.webContents.isDestroyed()
    )
      return null

    const contents = page.view.webContents
    const image = await contents.capturePage()
    return isCurrent(page) && page.view?.webContents === contents ? image.toDataURL() : null
  })
  ipcMain.handle('web-page:set-visible', (event, input: unknown) => {
    const owner = getOwner(event)
    const { id, visible } = z.object({ id: webPageIdSchema, visible: z.boolean() }).parse(input)
    const page = pages.get(owner.id)
    if (!page || page.id !== id || !isCurrent(page)) return
    page.suspended = !visible
    applyBounds(page)
  })
  ipcMain.handle('web-page:close', async (event, input: unknown) => {
    const owner = getOwner(event)
    const id = webPageIdSchema.parse(input)
    const page = pages.get(owner.id)
    if (page?.id === id) await closePage(page)
  })
  ipcMain.handle('web-page:go-back', (event, input: unknown): boolean => {
    const owner = getOwner(event)
    const id = webPageIdSchema.parse(input)
    const page = pages.get(owner.id)
    if (!page || page.id !== id || !isCurrent(page) || !page.initialized || !page.view) return false
    if (page.historyPending) return true
    const contents = page.view.webContents
    if (contents.isDestroyed() || !contents.navigationHistory.canGoBack()) return false
    page.historyPending = true
    publishState(page, page.status)
    contents.navigationHistory.goBack()
    return true
  })
  ipcMain.handle('web-page:open-link', (event, input: unknown) => {
    openLink(getOwner(event), z.string().trim().min(1).max(4096).parse(input))
  })
  onAuthSessionInvalidated(() => {
    void clearWebPages()
  })
}
