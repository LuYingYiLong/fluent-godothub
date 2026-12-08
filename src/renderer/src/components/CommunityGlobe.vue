<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElButton, ElResult } from 'element-plus'
import type { GlobeInstance } from 'globe.gl'
import type { MeshPhongMaterial } from 'three'
import type {
  CommunityFeature,
  CommunityGeometry,
  CommunityRegion
} from '@renderer/types/community-map'
import { getFeatureCenter, heatIntensity } from '@renderer/utils/community-map'

const props = defineProps<{
  world: CommunityGeometry
  detail: CommunityGeometry | null
  country: string | null
  countries: CommunityRegion[]
  regions: CommunityRegion[]
  selectedCode: string | null
  dark: boolean
  autoRotate: boolean
}>()
const emit = defineEmits<{ select: [code: string] }>()
const { t, locale } = useI18n()
const host = ref<HTMLElement>()
const failed = ref(false)
const initializing = ref(true)
const countriesByCode = computed(() => new Map(props.countries.map((row) => [row.code, row])))
const regionsByCode = computed(() => new Map(props.regions.map((row) => [row.code, row])))
const maximum = computed(() => Math.max(0, ...props.regions.map((row) => row.heat ?? 0)))
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let globe: GlobeInstance | undefined
let observer: ResizeObserver | undefined
let canvas: HTMLCanvasElement | undefined
let disposed = false
let initializationId = 0

function getRegion(object: object): CommunityRegion | undefined {
  const code = (object as CommunityFeature).properties.code
  return regionsByCode.value.get(code) ?? countriesByCode.value.get(code)
}

function color(object: object): string {
  const region = getRegion(object)
  if (region?.code === props.selectedCode) return props.dark ? '#fff0b3' : '#ef8f18'
  if (props.country && region?.code.length === 2 && region.code !== props.country) {
    return props.dark ? '#19334d' : '#c2d5e8'
  }
  if (region?.heat == null) return props.dark ? '#23445e' : '#adc6dc'
  const intensity = heatIntensity(region.heat, maximum.value)
  return `hsl(${195 - intensity * 175}, 85%, ${props.dark ? 48 + intensity * 12 : 43}%)`
}

function label(object: object): HTMLElement {
  const region = getRegion(object)
  const element = document.createElement('div')
  element.textContent = `${region?.name ?? ''}\n${t('communityMap.heat')}: ${
    region?.heat == null
      ? t('communityMap.noData')
      : new Intl.NumberFormat(locale.value).format(region.heat)
  }`
  Object.assign(element.style, {
    whiteSpace: 'pre-line',
    padding: '8px 12px',
    borderRadius: '8px',
    color: 'var(--el-text-color-primary)',
    background: 'var(--el-bg-color-overlay)',
    border: '1px solid var(--el-border-color)',
    font: '14px/1.6 sans-serif'
  })
  return element
}

function updateAppearance(): void {
  if (!globe) return
  const material = globe.globeMaterial() as MeshPhongMaterial
  material.color.set(props.dark ? '#081b30' : '#dcecf8')
  material.shininess = 8
  globe.atmosphereColor(props.dark ? '#28b9ef' : '#66b9dc').atmosphereAltitude(0.12)

  const features = props.detail
    ? [
        ...props.world.features.filter((feature) => feature.properties.code !== props.country),
        ...props.detail.features
      ]
    : props.world.features
  globe
    .polygonsData(features)
    .polygonCapColor((object) =>
      props.country ? color(object) : props.dark ? '#102b42' : '#cbdfea'
    )
    .polygonSideColor(() => (props.dark ? '#0a2238' : '#a5c6da'))
    .polygonStrokeColor(() => (props.dark ? '#326586' : '#83abc5'))
    .polygonAltitude((object) => {
      const region = getRegion(object)
      if (region?.code === props.selectedCode) return 0.022
      return props.country && region?.code.includes('-') ? 0.008 : 0.002
    })
    .hexPolygonsData(props.country ? [] : props.world.features)
    .hexPolygonColor(color)
    .hexPolygonAltitude(
      (object) => 0.006 + heatIntensity(getRegion(object)?.heat ?? null, maximum.value) * 0.026
    )
    .pathsData(props.world.lines.filter((line) => !props.country || line.country === props.country))
    .pathColor(() => (props.dark ? '#7dd3fc' : '#387aa7'))
    .polygonsTransitionDuration(reducedMotion.matches ? 0 : 300)
  updateAnimation()
}

function updateAnimation(): void {
  if (!globe) return
  globe.controls().autoRotate = props.autoRotate && !reducedMotion.matches
  if (document.hidden || failed.value) globe.pauseAnimation()
  else globe.resumeAnimation()
}

function resize(): void {
  if (!host.value || !globe) return
  const { clientWidth, clientHeight } = host.value
  if (clientWidth > 0 && clientHeight > 0) globe.width(clientWidth).height(clientHeight)
}

function focus(code?: string): void {
  if (!globe) return
  const region = code
    ? (regionsByCode.value.get(code) ?? countriesByCode.value.get(code))
    : undefined
  const center = code ? props.world.country_centers[code] : undefined
  const target = center ?? (region?.feature ? getFeatureCenter(region.feature) : null)
  globe.pointOfView(
    target
      ? { ...target, altitude: code?.includes('-') ? 0.4 : props.country ? 0.85 : 1.5 }
      : { lat: 20, lng: 110, altitude: 2.4 },
    reducedMotion.matches ? 0 : 900
  )
}

function onContextLost(event: Event): void {
  event.preventDefault()
  failed.value = true
  globe?.pauseAnimation()
}

function destroyGlobe(): void {
  canvas?.removeEventListener('webglcontextlost', onContextLost)
  canvas = undefined
  globe?._destructor()
  globe = undefined
  host.value?.replaceChildren()
}

async function initialize(): Promise<void> {
  const id = ++initializationId
  failed.value = false
  initializing.value = true
  destroyGlobe()
  try {
    const { default: Globe } = await import('globe.gl')
    if (disposed || id !== initializationId || !host.value) return
    globe = new Globe(host.value, {
      animateIn: !reducedMotion.matches,
      rendererConfig: { alpha: true, antialias: true }
    })
      .backgroundColor('rgba(0, 0, 0, 0)')
      .showAtmosphere(true)
      .hexPolygonResolution(3)
      .hexPolygonMargin(0.24)
      .polygonLabel(label)
      .hexPolygonLabel(label)
      .onPolygonClick((object) => emit('select', (object as CommunityFeature).properties.code))
      .onHexPolygonClick((object) => emit('select', (object as CommunityFeature).properties.code))
      .pathPoints('coordinates')
      .pathPointLat((point: [number, number]) => point[1])
      .pathPointLng((point: [number, number]) => point[0])
      .pathStroke(0.12)
      .pathDashLength(0.35)
      .pathDashGap(0.18)
    globe.renderer().setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    globe.controls().autoRotateSpeed = 0.45
    globe.controls().minDistance = globe.getGlobeRadius() * 1.15
    globe.controls().maxDistance = globe.getGlobeRadius() * 5
    canvas = globe.renderer().domElement
    canvas.addEventListener('webglcontextlost', onContextLost)
    resize()
    updateAppearance()
    focus(props.country ?? undefined)
  } catch (error) {
    if (disposed || id !== initializationId) return
    failed.value = true
    destroyGlobe()
    console.error('Failed to initialize the community globe', error)
  } finally {
    if (!disposed && id === initializationId) initializing.value = false
  }
}

watch(
  [
    () => props.dark,
    () => props.regions,
    () => props.countries,
    () => props.detail,
    () => props.selectedCode
  ],
  updateAppearance
)
watch(
  () => props.country,
  (country) => focus(country ?? undefined)
)
watch(() => props.autoRotate, updateAnimation)

onMounted(() => {
  observer = new ResizeObserver(resize)
  if (host.value) observer.observe(host.value)
  document.addEventListener('visibilitychange', updateAnimation)
  reducedMotion.addEventListener('change', updateAppearance)
  void initialize()
})

onBeforeUnmount(() => {
  disposed = true
  initializationId++
  observer?.disconnect()
  document.removeEventListener('visibilitychange', updateAnimation)
  reducedMotion.removeEventListener('change', updateAppearance)
  destroyGlobe()
})

defineExpose({ focus })
</script>

<template>
  <div v-loading="initializing" class="community-globe">
    <div
      ref="host"
      class="community-globe__canvas"
      role="img"
      :aria-label="t('communityMap.globeDescription')"
    />
    <ElResult
      v-if="failed"
      class="community-globe__error"
      icon="warning"
      :title="t('communityMap.globeUnavailable')"
    >
      <template #sub-title>{{ t('communityMap.globeFallback') }}</template>
      <template #extra
        ><ElButton @click="initialize">{{ t('communityMap.retry') }}</ElButton></template
      >
    </ElResult>
  </div>
</template>

<style scoped>
.community-globe,
.community-globe__canvas {
  width: 100%;
  height: 100%;
  min-width: 0;
}

.community-globe__error {
  position: absolute;
  inset: 0;
}
</style>
