import type { EngineCatalog } from './godot-engine'

export interface EngineApi {
  getCatalog(force?: boolean): Promise<EngineCatalog>
}
