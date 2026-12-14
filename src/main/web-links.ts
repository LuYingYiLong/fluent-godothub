import { shell, type BrowserWindow } from 'electron'
import { normalizeGodotHubUrl } from '@shared/ipc/web-page'

function parseExternalUrl(value: string): URL | null {
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
      ? url
      : null
  } catch {
    return null
  }
}

export function openExternalUrl(value: string): void {
  const url = parseExternalUrl(value)
  if (!url) return
  void shell.openExternal(url.href).catch(() => console.error('Failed to open external URL'))
}

export function openRendererLink(owner: BrowserWindow, value: string): void {
  const url = parseExternalUrl(value)
  if (!url) return
  const websiteUrl = normalizeGodotHubUrl(url.href)
  if (websiteUrl) {
    if (!owner.isDestroyed() && !owner.webContents.isDestroyed()) {
      owner.webContents.send('web-page:open-link', websiteUrl)
    }
  } else openExternalUrl(url.href)
}
