import {
  communityGeometrySchema,
  type CommunityFeature,
  type CommunityGeometry,
  type CommunityHeat,
  type CommunityRegion
} from '@renderer/types/community-map'

// 轮廓提取自用户提供的 community-map.har，运行时不请求原站地图文件
const geometryModules = import.meta.glob('../assets/maps/community/*.json', { import: 'default' })
const geometryCache = new Map<string, Promise<CommunityGeometry>>()

export function loadCommunityGeometry(country?: string): Promise<CommunityGeometry | null> {
  const name = country ?? 'world'
  const loader = geometryModules[`../assets/maps/community/${name}.json`]
  if (!loader) return Promise.resolve(null)
  const existing = geometryCache.get(name)
  if (existing) return existing
  const pending = loader()
    .then((data) => communityGeometrySchema.parse(data))
    .catch((error: unknown) => {
      geometryCache.delete(name)
      throw error
    })
  geometryCache.set(name, pending)
  return pending
}

export function buildCommunityRegions(
  geometry: CommunityGeometry | null,
  heat: CommunityHeat[],
  locale: string
): CommunityRegion[] {
  const heatByCode = new Map(heat.map((entry) => [entry.code, entry]))
  const regions = new Map<string, CommunityRegion>()
  for (const feature of geometry?.features ?? []) {
    const { code, name, name_zh } = feature.properties
    const entry = heatByCode.get(code)
    regions.set(code, {
      code,
      name: locale.startsWith('zh') ? name_zh || name : name,
      heat: entry?.heat ?? null,
      drilldown: entry?.drilldown ?? false,
      feature
    })
  }
  for (const entry of heat) {
    if (!regions.has(entry.code)) {
      regions.set(entry.code, { ...entry, name: entry.code })
    }
  }
  return [...regions.values()]
}

export function heatIntensity(heat: number | null, maximum: number): number {
  if (heat === null || heat <= 0 || maximum <= 0) return 0
  return Math.min(1, Math.log1p(heat) / Math.log1p(maximum))
}

export function getFeatureCenter(feature: CommunityFeature): { lat: number; lng: number } {
  const rings =
    feature.geometry.type === 'Polygon'
      ? feature.geometry.coordinates
      : feature.geometry.coordinates.flat()
  const positions = rings.flat()
  let x = 0
  let y = 0
  let latitude = 0
  for (const [lng, lat] of positions) {
    const radians = (lng * Math.PI) / 180
    x += Math.cos(radians)
    y += Math.sin(radians)
    latitude += lat
  }
  return {
    lat: positions.length ? latitude / positions.length : 0,
    lng: positions.length ? (Math.atan2(y, x) * 180) / Math.PI : 0
  }
}
