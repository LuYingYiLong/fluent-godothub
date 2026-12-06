import z from 'zod'

const appearanceSettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  material: z.enum(['mica', 'acrylic', 'none']).default('mica')
})

export const appSettingsSchema = z.object({
  schemaVersion: z.number().int().default(1),
  appearance: appearanceSettingsSchema.prefault({}),
  locale: z.enum(['zh-CN', 'en-US']).default('zh-CN')
})

export const appSettingsPatchSchema = z
  .object({
    appearance: z
      .object({
        theme: appearanceSettingsSchema.shape.theme.optional(),
        material: appearanceSettingsSchema.shape.material.optional()
      })
      .optional(),
    locale: appSettingsSchema.shape.locale.optional()
  })
  .strict()

export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppSettingsPatch = z.infer<typeof appSettingsPatchSchema>

export interface SettingsApi {
  get(): Promise<AppSettings>
  save(settings: AppSettings): Promise<AppSettings>
}

export const defaultSettings = appSettingsSchema.parse({})
