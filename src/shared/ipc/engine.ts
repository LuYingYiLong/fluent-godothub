import type { EngineCatalog, EngineDownloadUrl, EngineDownloadUrlRequest } from '../godot/engine'

export interface EngineApi {
  getCatalog(force?: boolean): Promise<EngineCatalog>
  getDownloadUrl(request: EngineDownloadUrlRequest): Promise<EngineDownloadUrl>
}
