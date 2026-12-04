import { safeStorage } from 'electron'
import settings from 'electron-settings'
import { z } from 'zod'
import type { AuthStatus, AuthUser } from '../../shared/auth'

const authSessionKey = 'auth'

const authUserSchema = z.object({
  id: z.string(),
  numberId: z.number(),
  name: z.string(),
  avatar: z.string()
})

let accessToken: string | null = null
let authUser: AuthUser | null = null

export async function restoreAuthSession(): Promise<AuthStatus> {
  // 清理旧版本以明文保存的 token
  try {
    await settings.unset('token')
  } catch (error) {
    console.warn('Could not remove the legacy plaintext token setting', error)
  }

  const storedSession = await settings.get(authSessionKey)
  const storedAuth =
    typeof storedSession === 'object' && storedSession !== null && !Array.isArray(storedSession)
      ? (storedSession as Record<string, unknown>)
      : null
  const encryptedToken = storedAuth?.encryptedAccessToken
  const storedUser = storedAuth?.user

  if (typeof encryptedToken !== 'string' || encryptedToken.length === 0) {
    await clearAuthSession()
    return getAuthStatus()
  }

  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    await clearAuthSession()
    return getAuthStatus()
  }

  try {
    const decrypted = await safeStorage.decryptStringAsync(Buffer.from(encryptedToken, 'base64'))
    const parsedUser = authUserSchema.safeParse(storedUser)
    if (!decrypted.result || !parsedUser.success) {
      await clearAuthSession()
      return getAuthStatus()
    }

    accessToken = decrypted.result
    authUser = parsedUser.data

    if (decrypted.shouldReEncrypt) {
      const encrypted = await safeStorage.encryptStringAsync(decrypted.result)
      await settings.set(`${authSessionKey}.encryptedAccessToken`, encrypted.toString('base64'))
    }
  } catch (error) {
    console.error('Failed to restore the encrypted auth session', error)
    await clearAuthSession()
  }

  return getAuthStatus()
}

export async function saveAuthSession(token: string, user: AuthUser): Promise<void> {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) {
    throw new Error('Secure credential storage is unavailable')
  }

  const encrypted = await safeStorage.encryptStringAsync(token)
  await settings.set(authSessionKey, {
    encryptedAccessToken: encrypted.toString('base64'),
    user: {
      id: user.id,
      numberId: user.numberId,
      name: user.name,
      avatar: user.avatar
    }
  })
  accessToken = token
  authUser = user
}

export async function clearAuthSession(): Promise<void> {
  accessToken = null
  authUser = null
  await settings.unset(authSessionKey)
}

export function getAuthStatus(): AuthStatus {
  return {
    isAuthenticated: accessToken !== null,
    user: authUser ? { ...authUser } : null
  }
}

export function getAccessToken(): string | null {
  return accessToken
}
