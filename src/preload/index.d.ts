import type { RendererApi } from '../shared/auth'

declare global {
  interface Window {
    api: RendererApi
  }
}

export {}
