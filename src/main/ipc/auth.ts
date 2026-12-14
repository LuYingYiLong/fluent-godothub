import axios from 'axios'
import { ipcMain } from 'electron'
import { z } from 'zod'
import { getAuthRevision, getAuthStatus } from '../auth/session'
import { getUserAccess } from '../auth/access'
import { loginWithPhone, refreshUserRecord, requestPhoneLoginCode } from '../auth/godothub'
import type { MainIpcContext } from './context'

const loginCredentialsSchema = z.object({
  phone: z.string().trim().regex(/^\+?\d{6,20}$/),
  code: z.string().trim().regex(/^\d{4,8}$/)
})

const requestCodeSchema = z.object({
  phone: z.string().trim().regex(/^\+?\d{6,20}$/),
  captchaVerifyParam: z.string().min(1).max(12_000).refine((value) => value.trim().length > 0)
})

export function registerAuthIpcHandlers(context: MainIpcContext): void {
  const { assertTrustedIpcSender } = context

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
      await context.completeLogin(result.session.token, result.session.user)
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
        await context.handleExpiredAuthSession(authRevision)
      }
      throw error
    }
  })

  ipcMain.handle('auth:logout', async (event) => {
    assertTrustedIpcSender(event)
    await context.logout()
  })
}
