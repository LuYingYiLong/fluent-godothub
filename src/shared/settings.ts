import z from 'zod'

const appearanceSettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).default('system')
})

const navigationSettingsSchema = z.object({
  collapsed: z.boolean().default(false)
})

export const appSettingsSchema = z.object({
  schemaVersion: z.number().int().default(1),
  appearance: appearanceSettingsSchema.prefault({}),
  navigation: navigationSettingsSchema.prefault({}),
  locale: z.enum(['zh-CN', 'en-US']).default('zh-CN')
})

export const appSettingsPatchSchema = z
  .object({
    appearance: z
      .object({
        theme: appearanceSettingsSchema.shape.theme.removeDefault().optional()
      })
      .optional(),
    navigation: z
      .object({
        collapsed: navigationSettingsSchema.shape.collapsed.removeDefault().optional()
      })
      .optional(),
    locale: appSettingsSchema.shape.locale.removeDefault().optional()
  })
  .strict()

export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppSettingsPatch = z.infer<typeof appSettingsPatchSchema>

export interface SettingsApi {
  get(): Promise<AppSettings>
  save(settings: AppSettings): Promise<AppSettings>
}

export const defaultSettings = appSettingsSchema.parse({})
