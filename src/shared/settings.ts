import z from 'zod'
import { appLanguageSchema, contentRegionSchema } from './locale'

const appearanceSettingsSchema = z.object({
  theme: z.enum(['system', 'light', 'dark']).default('system')
})

const navigationSettingsSchema = z.object({
  collapsed: z.boolean().default(false)
})

export const MAX_DOWNLOAD_RATE_KB = Math.floor(Number.MAX_SAFE_INTEGER / 1024)
const downloadSettingsSchema = z.object({
  // 空字符串表示使用当前操作系统的下载目录，由主进程解析
  directory: z
    .string()
    .refine((value) => !value.includes('\0'))
    .default(''),
  rateLimitKB: z.number().int().min(0).max(MAX_DOWNLOAD_RATE_KB).default(0)
})

export const appSettingsSchema = z.object({
  schemaVersion: z.number().int().default(1),
  appearance: appearanceSettingsSchema.prefault({}),
  navigation: navigationSettingsSchema.prefault({}),
  downloads: downloadSettingsSchema.prefault({}),
  language: appLanguageSchema.default('auto'),
  region: contentRegionSchema.default('auto')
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
    downloads: z
      .object({
        directory: downloadSettingsSchema.shape.directory.removeDefault().optional(),
        rateLimitKB: downloadSettingsSchema.shape.rateLimitKB.removeDefault().optional()
      })
      .optional(),
    language: appLanguageSchema.optional(),
    region: contentRegionSchema.optional()
  })
  .strict()

export type AppSettings = z.infer<typeof appSettingsSchema>
export type AppSettingsPatch = z.infer<typeof appSettingsPatchSchema>

export interface SettingsApi {
  get(): Promise<AppSettings>
  save(settings: AppSettings): Promise<AppSettings>
  chooseDownloadDirectory(): Promise<string | null>
  getSystemLanguages(): Promise<string[]>
}

export const defaultSettings = appSettingsSchema.parse({})
