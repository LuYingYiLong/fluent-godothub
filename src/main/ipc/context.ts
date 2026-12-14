import type { BrowserWindow, IpcMainInvokeEvent } from 'electron'
import type { AppSettings } from '@shared/app/settings'
import type { AuthUser } from '@shared/ipc/auth'

export interface MainIpcContext {
  assertTrustedIpcSender(event: IpcMainInvokeEvent): void
  isTrustedRendererUrl(rawUrl: string): boolean
  getMainWindow(): BrowserWindow | null
  openExternalUrl(url: string): void
  openRendererLink(window: BrowserWindow, url: string): void
  handleAuthenticatedApiRequest<T>(request: () => Promise<T>): Promise<T>
  handleExpiredAuthSession(expectedRevision: number): Promise<void>
  completeLogin(token: string, user: AuthUser): Promise<void>
  logout(): Promise<void>
  applySettings(settings: AppSettings): void
}
