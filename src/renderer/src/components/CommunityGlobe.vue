<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue'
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
  horizontalOffset: number
  dark: boolean
  autoRotate: boolean
}>()
const emit = defineEmits<{ select: [code: string]; ready: [] }>()
const { t, locale } = useI18n()
const host = ref<HTMLElement>()
const failed = ref(false)
const initializing = ref(true)
const countriesByCode = computed(() => new Map(props.countries.map((row) => [row.code, row])))
const regionsByCode = computed(() => new Map(props.regions.map((row) => [row.code, row])))
const maximum = computed(() => Math.max(0, ...props.regions.map((row) => row.heat ?? 0)))

/** 中性灰调色板：只保留一个强调色用于选中态 */
const PALETTE = {
  light: {
    ocean: '#e8eaed',
    atmosphere: '#c9ced5',
    land: '#cfd3d8',
    landDim: '#dee1e5',
    side: '#bcc1c7',
    stroke: '#a9aeb6',
    path: '#9aa1a9',
    selected: '#0067c0'
  },
  dark: {
    ocean: '#15171a',
    atmosphere: '#394049',
    land: '#24282e',
    landDim: '#1c1f24',
    side: '#1a1d22',
    stroke: '#3c424a',
    path: '#7f8791',
    selected: '#4cc2ff'
  }
} as const

const palette = computed(() => (props.dark ? PALETTE.dark : PALETTE.light))
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
let globe: GlobeInstance | undefined
let observer: ResizeObserver | undefined
let canvas: HTMLCanvasElement | undefined
let initializationResizeFrame: number | undefined
let disposed = false
let initializationId = 0
let active = true

function getRegion(object: object): CommunityRegion | undefined {
  const code = (object as CommunityFeature).properties.code
  return regionsByCode.value.get(code) ?? countriesByCode.value.get(code)
}

function color(object: object): string {
  const region = getRegion(object)
  if (region?.code === props.selectedCode) return palette.value.selected
  if (props.country && region?.code.length === 2 && region.code !== props.country) {
    return palette.value.landDim
  }
  if (region?.heat == null) return palette.value.land
  const intensity = heatIntensity(region.heat, maximum.value)
  // 热度保留彩色渐变，只有底图走中性灰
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
  material.color.set(palette.value.ocean)
  material.shininess = 3
  globe.atmosphereColor(palette.value.atmosphere).atmosphereAltitude(0.1)

  const features = props.detail
    ? [
        ...props.world.features.filter((feature) => feature.properties.code !== props.country),
        ...props.detail.features
      ]
    : props.world.features
  // 下钻时不画六边形/圆点；世界视图只给有热度的区域铺圆点
  const dotFeatures = props.country
    ? []
    : props.world.features.filter((feature) => getRegion(feature)?.heat != null)

  globe
    .polygonsData(features)
    .polygonCapColor((object) => (props.country ? color(object) : palette.value.land))
    .polygonSideColor(() => palette.value.side)
    .polygonStrokeColor(() => palette.value.stroke)
    .polygonAltitude((object) => {
      const region = getRegion(object)
      if (region?.code === props.selectedCode) return 0.02
      return props.country && region?.code.includes('-') ? 0.003 : 0.005
    })
    .hexPolygonsData(dotFeatures)
    .hexPolygonColor(color)
    .hexPolygonAltitude(
      (object) => 0.006 + heatIntensity(getRegion(object)?.heat ?? null, maximum.value) * 0.026
    )
    .pathsData(props.world.lines.filter((line) => !props.country || line.country === props.country))
    .pathColor(() => palette.value.path)
    .polygonsTransitionDuration(reducedMotion.matches ? 0 : 300)
  updateAnimation()
}

function updateAnimation(): void {
  if (!globe) return
  globe.controls().autoRotate = props.autoRotate && !reducedMotion.matches
  if (!active || document.hidden || failed.value) globe.pauseAnimation()
  else globe.resumeAnimation()
}

function resize(): void {
  if (!host.value || !globe) return
  const { clientWidth, clientHeight } = host.value
  if (clientWidth > 0 && clientHeight > 0) {
    globe.width(clientWidth).height(clientHeight)
    applyHorizontalOffset()
  }
}

function applyHorizontalOffset(): void {
  // globe.gl 会在尺寸变化时按自身的 viewOffset 状态重设相机
  // globeOffset 的方向与原先的 setViewOffset 相反
  globe?.globeOffset([-props.horizontalOffset, 0])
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
      .onGlobeReady(() => emit('ready'))
      .hexPolygonResolution(3)
      .hexPolygonMargin(0.24)
      .hexPolygonUseDots(true)
      .hexPolygonDotResolution(14)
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
    if (!disposed && id === initializationId) {
      initializing.value = false
      initializationResizeFrame = requestAnimationFrame(() => {
        initializationResizeFrame = undefined
        if (!disposed && id === initializationId) resize()
      })
    }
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
watch(() => props.horizontalOffset, applyHorizontalOffset)

onMounted(() => {
  observer = new ResizeObserver(resize)
  if (host.value) observer.observe(host.value)
  document.addEventListener('visibilitychange', updateAnimation)
  reducedMotion.addEventListener('change', updateAppearance)
  void initialize()
})

onActivated(() => {
  active = true
  updateAnimation()
})

onDeactivated(() => {
  active = false
  updateAnimation()
})

onBeforeUnmount(() => {
  disposed = true
  initializationId++
  if (initializationResizeFrame !== undefined) {
    cancelAnimationFrame(initializationResizeFrame)
    initializationResizeFrame = undefined
  }
  observer?.disconnect()
  document.removeEventListener('visibilitychange', updateAnimation)
  reducedMotion.removeEventListener('change', updateAppearance)
  destroyGlobe()
})

defineExpose({ focus, recalculateLayout: resize })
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

/* globe.gl 给提示容器注入的默认样式：padding + rgba(0,0,0,.6) 黑底，这里清掉 */
.community-globe :deep(.float-tooltip-kap) {
  padding: 0;
  color: inherit;
  background: transparent;
  border-radius: 0;
}
</style>
