import { z } from 'zod'

export const oauthProviderSecuritySchema = z.object({
  bound: z.boolean(),
  nickname: z.string(),
  can_unbind: z.boolean(),
  blocked_reason: z.string(),
  is_last_login_method: z.boolean()
})

export const accountDeletionPolicySchema = z.object({
  allowed: z.boolean(),
  blocked_reason: z.string(),
  confirmation_text: z.string()
})

export const accountSecurityResponseSchema = z.object({
  user_id: z.string().min(1),
  number_id: z.number().int().positive(),
  phone_bound: z.boolean(),
  phone_masked: z.string(),
  email_bound: z.boolean(),
  email_masked: z.string(),
  email_verified: z.boolean(),
  real_name_verified: z.boolean(),
  real_name_masked: z.string(),
  account_region: z.string(),
  registration_country: z.string(),
  account_status: z.string(),
  regional_identity_verified: z.boolean(),
  full_client_enabled: z.boolean(),
  oauth_providers: z.object({
    qq: oauthProviderSecuritySchema,
    wechat: oauthProviderSecuritySchema
  }),
  account_deletion: accountDeletionPolicySchema
})

export type OAuthProviderSecurity = z.infer<typeof oauthProviderSecuritySchema>
export type AccountDeletionPolicy = z.infer<typeof accountDeletionPolicySchema>
export type AccountSecurityResponse = z.infer<typeof accountSecurityResponseSchema>
