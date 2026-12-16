import { setupDownloadIpc } from '../downloads/ipc'
import { setupWebPageIpc } from '../web-page'
import type { MainIpcContext } from './context'
import { registerAccountIpcHandlers } from './account'
import { registerActivityIpcHandlers } from './activity'
import { registerAppIpcHandlers } from './app'
import { registerAuthIpcHandlers } from './auth'
import { registerCatalogIpcHandlers } from './catalog'
import { registerSettingsIpcHandlers } from './settings'
import { registerWorkIpcHandlers } from './work'
import { registerCommunityIpcHandlers } from './community'
import { registerHistoryIpcHandlers } from './history'

export function registerMainIpcHandlers(context: MainIpcContext): void {
  setupWebPageIpc(
    context.assertTrustedIpcSender,
    context.getMainWindow,
    context.openExternalUrl,
    context.openRendererLink
  )
  setupDownloadIpc(context.assertTrustedIpcSender, context.isTrustedRendererUrl)

  registerAccountIpcHandlers(context)
  registerActivityIpcHandlers(context)
  registerAppIpcHandlers(context)
  registerAuthIpcHandlers(context)
  registerCatalogIpcHandlers(context)
  registerSettingsIpcHandlers(context)
  registerWorkIpcHandlers(context)
  registerCommunityIpcHandlers(context)
  registerHistoryIpcHandlers(context)
}
