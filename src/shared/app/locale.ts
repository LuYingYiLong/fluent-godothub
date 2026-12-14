import { z } from 'zod'

export const appLanguageSchema = z.enum(['auto', 'zh-CN', 'en-US'])
export const godotHubLocaleSchema = z.enum(['en', 'zh', 'es', 'de', 'ja', 'fr', 'pt', 'ru'])
export const contentRegionSchema = z.enum(['auto', ...godotHubLocaleSchema.options])

export type AppLanguage = z.infer<typeof appLanguageSchema>
export type GodotHubLocale = z.infer<typeof godotHubLocaleSchema>
export type ContentRegion = z.infer<typeof contentRegionSchema>
export type ResolvedAppLanguage = Exclude<AppLanguage, 'auto'>

function languageCode(locale: string): string {
  return locale.replaceAll('_', '-').split('-')[0].toLowerCase()
}

export function resolveAppLanguage(
  language: AppLanguage,
  systemLanguages: readonly string[]
): ResolvedAppLanguage {
  if (language !== 'auto') return language
  for (const locale of systemLanguages) {
    const code = languageCode(locale)
    if (code === 'zh') return 'zh-CN'
    if (code === 'en') return 'en-US'
  }
  return 'en-US'
}

export function resolveContentRegion(
  region: ContentRegion,
  systemLanguages: readonly string[]
): GodotHubLocale {
  if (region !== 'auto') return region
  for (const locale of systemLanguages) {
    const parsed = godotHubLocaleSchema.safeParse(languageCode(locale))
    if (parsed.success) return parsed.data
  }
  return 'en'
}
