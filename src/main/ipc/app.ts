import { ipcMain } from 'electron'
import { release } from 'node:os'
import { shouldPreferFluentIcons } from '@shared/app/platform'
import type { PlatformInfo } from '@shared/app/platform'
import type { MainIpcContext } from './context'

export function registerAppIpcHandlers(context: MainIpcContext): void {
  ipcMain.handle('app:get-platform-info', (event): PlatformInfo => {
    context.assertTrustedIpcSender(event)
    const systemVersion = release()
    return {
      platform: process.platform,
      arch: process.arch,
      systemVersion,
      preferFluentIcons: shouldPreferFluentIcons(process.platform, systemVersion)
    }
  })

  ipcMain.handle('app:get-runtime-versions', (event) => {
    context.assertTrustedIpcSender(event)
    return {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node
    }
  })
}
