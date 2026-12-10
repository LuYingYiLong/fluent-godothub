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
let authRevision = 0
let pendingMutation: Promise<void> = Promise.resolve()
const invalidationListeners = new Set<() => void>()

function invalidateAuthSession(): number {
  authRevision += 1
  accessToken = null
  authUser = null
  for (const listener of invalidationListeners) listener()
  return authRevision
}

function enqueueMutation(mutate: () => Promise<void>): Promise<void> {
  const result = pendingMutation.then(mutate)
  pendingMutation = result.catch(() => undefined)
  return result
}

export function getAuthRevision(): number {
  return authRevision
}

export function assertAuthRevision(revision: number): void {
  if (revision !== authRevision) throw new Error('The authenticated session has changed')
}

export function onAuthSessionInvalidated(listener: () => void): () => void {
  invalidationListeners.add(listener)
  return () => invalidationListeners.delete(listener)
}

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

export function saveAuthSession(
  token: string,
  user: AuthUser,
  expectedRevision?: number
): Promise<void> {
  // 新登录先撤销旧账号；资料刷新只允许更新它开始时的会话
  const revision = expectedRevision ?? invalidateAuthSession()
  return enqueueMutation(async () => {
    assertAuthRevision(revision)
    if (!(await safeStorage.isAsyncEncryptionAvailable())) {
      throw new Error('Secure credential storage is unavailable')
    }
    const encrypted = await safeStorage.encryptStringAsync(token)
    assertAuthRevision(revision)
    await settings.set(authSessionKey, {
      encryptedAccessToken: encrypted.toString('base64'),
      user: { ...user }
    })
    assertAuthRevision(revision)
    accessToken = token
    authUser = { ...user }
  })
}

export function clearAuthSession(): Promise<void> {
  invalidateAuthSession()
  return enqueueMutation(async () => {
    await settings.unset(authSessionKey)
  })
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
