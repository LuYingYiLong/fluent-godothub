import type {
  EngineCatalog,
  EngineDownloadUrl,
  EngineDownloadUrlRequest
} from '../../../shared/godot-engine'

export function getEngineCatalog(force = false): Promise<EngineCatalog> {
  return window.api.engine.getCatalog(force)
}

export function getDownloadUrl(request: EngineDownloadUrlRequest): Promise<EngineDownloadUrl> {
  return window.api.engine.getDownloadUrl(request)
}
