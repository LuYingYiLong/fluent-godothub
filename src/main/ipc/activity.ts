import { BrowserWindow, ipcMain } from 'electron'
import { claimTaskRewardIdSchema } from '@shared/godothub/task-rewards'
import {
  saveShippingAddressRequestSchema,
  shippingAddressIdSchema,
  updateShippingAddressRequestSchema
} from '@shared/godothub/shipping'
import { leaderboardKindSchema } from '@shared/godothub/leaderboards'
import {
  createShippingAddress,
  deleteShippingAddress,
  getShippingRegions,
  getUserShippingAddresses,
  setDefaultShippingAddress,
  updateShippingAddress
} from '../account/shipping'
import { getSystemMessages } from '../activity/system-messages'
import {
  getEngagementSnapshot,
  onEngagementChanged,
  refreshEngagementSummary,
  startEngagementSummary
} from '../engagement'
import { dailyCheckIn, getCheckInStatus } from '../activity/check-in'
import { getMyMedals } from '../activity/medals'
import { claimTaskReward, getTaskRewards } from '../activity/task-rewards'
import { getLeaderboard } from '../activity/leaderboards'
import type { MainIpcContext } from './context'

export function registerActivityIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender, isTrustedRendererUrl } = context

  onEngagementChanged((snapshot) => {
    for (const window of BrowserWindow.getAllWindows()) {
      const contents = window.webContents
      if (!contents.isDestroyed() && isTrustedRendererUrl(contents.getURL())) {
        contents.send('engagement:changed', snapshot)
      }
    }
  })

  ipcMain.handle('system-messages:get-list', (event) => {
    assertTrustedIpcSender(event)
    return getSystemMessages()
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

  ipcMain.handle('medals:get-mine', (event) => {
    assertTrustedIpcSender(event)
    return getMyMedals()
  })

  ipcMain.handle('task-rewards:get-list', (event) => {
    assertTrustedIpcSender(event)
    return getTaskRewards()
  })

  ipcMain.handle('task-rewards:claim', (event, taskId: unknown) => {
    assertTrustedIpcSender(event)
    return claimTaskReward(claimTaskRewardIdSchema.parse(taskId))
  })

  ipcMain.handle('leaderboards:get', (event, kind: unknown) => {
    assertTrustedIpcSender(event)
    return getLeaderboard(leaderboardKindSchema.parse(kind))
  })
}
