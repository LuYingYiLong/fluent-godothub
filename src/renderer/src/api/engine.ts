import type { EngineCatalog } from '../../../shared/godot-engine'

export function getEngineCatalog(force = false): Promise<EngineCatalog> {
  return window.api.engine.getCatalog(force)
}
