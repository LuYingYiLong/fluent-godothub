import { ipcMain } from 'electron'
import {
  createRechargeOrderRequestSchema,
  getRechargeOrderRequestSchema
} from '@shared/godothub/payments'
import { creatorTipRequestSchema } from '@shared/godothub/creator-tips'
import {
  creatorCommissionPercentSchema,
  creatorTipsReceivedOptionsSchema,
  membershipIncomeCurrencySchema
} from '@shared/godothub/creator-points'
import { apiKeyIdSchema, createApiKeyRequestSchema } from '@shared/godothub/api-keys'
import { getUserWallet } from '../account/wallet'
import { createRechargeOrder, getRechargeOrder, getRechargeProducts } from '../account/payments'
import { sendCreatorTip } from '../account/creator-tips'
import {
  getCreatorCommission,
  getMembershipIncome,
  getReceivedCreatorTips,
  updateCreatorCommission
} from '../account/creator-points'
import { getUserAccountSecurity } from '../account/account-security'
import { createApiKey, listApiKeys, revokeApiKey } from '../account/api-keys'
import { getAccountStoreIdentifier } from '../account/store-identifier'
import type { MainIpcContext } from './context'

export function registerAccountIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender, handleAuthenticatedApiRequest } = context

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
    return createRechargeOrder(createRechargeOrderRequestSchema.parse(request))
  })

  ipcMain.handle('payments:get-recharge-order', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return getRechargeOrder(getRechargeOrderRequestSchema.parse(input))
  })

  ipcMain.handle('creator-tips:send', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => sendCreatorTip(creatorTipRequestSchema.parse(input)))
  })

  ipcMain.handle('creator-points:get-received-tips', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    const options = creatorTipsReceivedOptionsSchema.parse(input ?? {})
    return handleAuthenticatedApiRequest(() => getReceivedCreatorTips(options))
  })

  ipcMain.handle('creator-points:get-commission', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getCreatorCommission())
  })

  ipcMain.handle('creator-points:update-commission', (event, percent: unknown) => {
    assertTrustedIpcSender(event)
    const validatedPercent = creatorCommissionPercentSchema.parse(percent)
    return handleAuthenticatedApiRequest(() => updateCreatorCommission(validatedPercent))
  })

  ipcMain.handle('creator-points:get-membership-income', (event, currency: unknown) => {
    assertTrustedIpcSender(event)
    const validatedCurrency = membershipIncomeCurrencySchema.parse(currency ?? 'credit')
    return handleAuthenticatedApiRequest(() => getMembershipIncome(validatedCurrency))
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
    return handleAuthenticatedApiRequest(() =>
      createApiKey(createApiKeyRequestSchema.parse(input))
    )
  })

  ipcMain.handle('api-keys:revoke', (event, input: unknown) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => revokeApiKey(apiKeyIdSchema.parse(input)))
  })

  ipcMain.handle('account:get-store-identifier', (event) => {
    assertTrustedIpcSender(event)
    return handleAuthenticatedApiRequest(() => getAccountStoreIdentifier())
  })
}
