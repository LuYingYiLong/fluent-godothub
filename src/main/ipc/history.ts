import { ipcMain } from 'electron'
import { historyLocaleSchema } from '@shared/godothub/history'
import { clearCommunityHistory, getCommunityHistory, getPlayedWorks } from '../activity/history'
import type { MainIpcContext } from './context'

export function registerHistoryIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender, handleAuthenticatedApiRequest } = context

  ipcMain.handle('history:get-played-works', (event, locale: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getPlayedWorks(historyLocaleSchema.parse(locale)))
  })

  ipcMain.handle('history:get-community', (event, locale: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() =>
      getCommunityHistory(historyLocaleSchema.parse(locale))
    )
  })

  ipcMain.handle('history:clear-community', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => clearCommunityHistory())
  })
}
