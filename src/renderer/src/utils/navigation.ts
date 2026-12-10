import type { RouteLocationRaw } from 'vue-router'
import { normalizeGodotHubUrl } from '../../../shared/web-page'

export function getWebPageLocation(value: string): RouteLocationRaw | null {
  const url = normalizeGodotHubUrl(value)
  return url ? { name: 'web-page', query: { url } } : null
}

export function openExternalLink(url: string): Promise<void> {
  return window.api.webPage.openLink(url)
}
