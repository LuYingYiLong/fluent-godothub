import { z } from 'zod'
import type { GodotHubLocale } from '../app/locale'

export const godotHubWebsiteOrigin = 'https://godothub.com'

export function normalizeGodotHubUrl(value: string): string | null {
  try {
    const url = new URL(value)
    return url.origin === godotHubWebsiteOrigin && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export const godotHubPageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(4096)
  .refine((value) => normalizeGodotHubUrl(value) !== null)
  .transform((value) => normalizeGodotHubUrl(value)!)

export function getGodotHubEventUrl(locale: GodotHubLocale): string {
  return `${godotHubWebsiteOrigin}${locale === 'en' ? '' : `/${locale}`}/event`
}

export const webPageBoundsSchema = z.object({
  x: z.number().finite().min(0),
  y: z.number().finite().min(0),
  width: z.number().finite().min(0),
  height: z.number().finite().min(0)
})

export const webPageIdSchema = z.uuid()
export const openWebPageSchema = z.object({
  id: webPageIdSchema,
  url: godotHubPageUrlSchema,
  bounds: webPageBoundsSchema
})

export type WebPageBounds = z.infer<typeof webPageBoundsSchema>
export type OpenWebPageRequest = z.infer<typeof openWebPageSchema>
export interface WebPageState {
  id: string
  status: 'loading' | 'ready' | 'error'
  canGoBack: boolean
}

export interface WebPageSnapshot {
  id: string
  dataUrl: string | null
}

export interface WebPageApi {
  open(request: OpenWebPageRequest): Promise<void>
  setBounds(id: string, bounds: WebPageBounds): Promise<void>
  capture(id: string): Promise<string | null>
  setVisible(id: string, visible: boolean): Promise<void>
  close(id: string): Promise<void>
  goBack(id: string): Promise<boolean>
  openLink(url: string): Promise<void>
  onOpenLink(callback: (url: string) => void): () => void
  onStateChanged(callback: (state: WebPageState) => void): () => void
  onSnapshotChanged(callback: (snapshot: WebPageSnapshot) => void): () => void
}
