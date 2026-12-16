<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElRow,
  ElSkeleton,
  ElSpace,
  ElStatistic,
  ElTable,
  ElTableColumn,
  ElScrollbar
} from 'element-plus'
import { ArrowLeft, ChevronRight, LocateFixed, Pause, Play } from 'lucide-vue-next'
import CommunityGlobe from '@renderer/components/CommunityGlobe.vue'
import { getCommunityMap } from '@renderer/api/community-map'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { buildCommunityRegions, loadCommunityGeometry } from '@renderer/utils/community-map'
import { getCommunityMapCacheExpiresAt } from '@renderer/utils/community-map-cache'
import type {
  CommunityGeometry,
  CommunityMapResponse,
  CommunityRegion
} from '@renderer/types/community-map'

const { t, locale } = useI18n()
const router = useRouter()
const { isDark } = useAppSettings()
const world = shallowRef<CommunityGeometry | null>(null)
const detail = shallowRef<CommunityGeometry | null>(null)
const response = shallowRef<CommunityMapResponse | null>(null)
const country = ref<string | null>(null)
const selectedCode = ref<string | null>(null)
const compactViewportQuery = window.matchMedia('(max-width: 1199px)')
const isCompactViewport = ref(compactViewportQuery.matches)
const autoRotate = ref(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const globeHorizontalOffset = ref(0)
const isCurrentMap = computed(() => router.currentRoute.value.name === 'community-map')
const loading = ref(false)
const error = ref(false)
const globeRef = ref<InstanceType<typeof CommunityGlobe>>()
let layoutObserver: ResizeObserver | undefined
let requestedCountry: string | null = null
let requestId = 0
let requestController: AbortController | undefined
let refreshTimer: ReturnType<typeof setTimeout> | undefined
let disposed = false

const countries = computed(() =>
  buildCommunityRegions(world.value, response.value?.countries ?? [], locale.value)
)
const regions = computed(() =>
  country.value
    ? buildCommunityRegions(detail.value, response.value?.subdivisions ?? [], locale.value)
    : countries.value
)
const ranking = computed(() =>
  regions.value
    .filter((region) => region.heat !== null)
    .sort((a, b) => (b.heat ?? 0) - (a.heat ?? 0) || a.name.localeCompare(b.name, locale.value))
)
const totalHeat = computed(() =>
  country.value
    ? (countries.value.find((region) => region.code === country.value)?.heat ?? 0)
    : ranking.value.reduce(
        (sum, region) => sum + (region.heat ?? 0),
        response.value?.unassigned_heat ?? 0
      )
)
const activeRegions = computed(
  () => ranking.value.filter((region) => (region.heat ?? 0) > 0).length
)

function formatNumber(value: number): string {
  return new Intl.NumberFormat(locale.value).format(value)
}

function scheduleRefresh(): void {
  clearTimeout(refreshTimer)
  if (disposed || !isCurrentMap.value || document.hidden || !response.value) return
  const delay = Math.max(
    60_000,
    getCommunityMapCacheExpiresAt(country.value ?? undefined) - Date.now()
  )
  refreshTimer = setTimeout(() => void loadView(country.value), Math.min(delay, 2_147_483_647))
}

async function loadView(nextCountry: string | null): Promise<void> {
  if (disposed) return
  requestedCountry = nextCountry
  const id = ++requestId
  requestController?.abort()
  requestController = new AbortController()
  clearTimeout(refreshTimer)
  loading.value = true
  error.value = false
  try {
    const [worldGeometry, detailGeometry, data] = await Promise.all([
      world.value ? Promise.resolve(world.value) : loadCommunityGeometry(),
      nextCountry ? loadCommunityGeometry(nextCountry) : Promise.resolve(null),
      getCommunityMap(nextCountry ?? undefined, requestController.signal)
    ])
    if (disposed || id !== requestId) return
    if (!worldGeometry) throw new Error('World geometry is unavailable')
    world.value = worldGeometry
    detail.value = detailGeometry
    response.value = data
    country.value = nextCountry
    selectedCode.value = null
    if (nextCountry) autoRotate.value = false
    else autoRotate.value = true
  } catch (cause) {
    if (disposed || id !== requestId) return
    error.value = true
    console.error('Failed to load the community map', cause)
  } finally {
    if (!disposed && id === requestId) {
      loading.value = false
      scheduleRefresh()
    }
  }
}

function selectRegion(code: string): void {
  if (loading.value) return
  const row =
    regions.value.find((region) => region.code === code) ??
    countries.value.find((region) => region.code === code)
  if (!row) return
  if (row.drilldown && code.length === 2) {
    void loadView(code)
  } else if (country.value && code.length === 2) {
    void loadView(null).then(() => {
      if (!disposed && country.value === null && !error.value) {
        selectedCode.value = code
        globeRef.value?.focus(code)
      }
    })
  } else {
    selectedCode.value = code
    autoRotate.value = false
    globeRef.value?.focus(code)
  }
}

function onRowClick(row: CommunityRegion): void {
  selectRegion(row.code)
}

function onVisibilityChanged(): void {
  clearTimeout(refreshTimer)
  if (!isCurrentMap.value || document.hidden) return
  if (response.value && getCommunityMapCacheExpiresAt(country.value ?? undefined) <= Date.now()) {
    void loadView(country.value)
  } else {
    scheduleRefresh()
  }
}

function onCompactViewportChanged(event: MediaQueryListEvent): void {
  isCompactViewport.value = event.matches
  updateGlobeHorizontalOffset()
}

function updateGlobeHorizontalOffset(): void {
  const shell = document.querySelector<HTMLElement>('.app-shell')
  const aside = document.querySelector<HTMLElement>('.app-aside')
  if (!shell || !aside) return

  const shellWidth = shell.clientWidth
  const sidebarWidth = aside.getBoundingClientRect().width
  if (isCompactViewport.value) {
    // 小屏侧栏位于左侧，取景向右移半个侧栏宽度以居中可见区域
    globeHorizontalOffset.value = -sidebarWidth / 2
    return
  }

  const panelWidth = ((shellWidth - sidebarWidth - 48) * 7) / 24
  // 给右侧信息卡留出视觉空间；相机投影偏移不会缩小或平移画布
  globeHorizontalOffset.value = (panelWidth - sidebarWidth) / 2
}

async function onGlobeReady(): Promise<void> {
  updateGlobeHorizontalOffset()
  await nextTick()
  globeRef.value?.recalculateLayout()
}

onMounted(() => {
  compactViewportQuery.addEventListener('change', onCompactViewportChanged)
  document.addEventListener('visibilitychange', onVisibilityChanged)
  updateGlobeHorizontalOffset()
  layoutObserver = new ResizeObserver(updateGlobeHorizontalOffset)
  const shell = document.querySelector<HTMLElement>('.app-shell')
  const aside = document.querySelector<HTMLElement>('.app-aside')
  if (shell) layoutObserver.observe(shell)
  if (aside) layoutObserver.observe(aside)
  void loadView(null)
})

onBeforeUnmount(() => {
  disposed = true
  requestId++
  requestController?.abort()
  clearTimeout(refreshTimer)
  layoutObserver?.disconnect()
  compactViewportQuery.removeEventListener('change', onCompactViewportChanged)
  document.removeEventListener('visibilitychange', onVisibilityChanged)
})
</script>

<template>
  <main class="community-page__shell">
    <Teleport v-if="world && response && isCurrentMap" to="#app-background-layer">
      <div class="community-page__globe">
        <CommunityGlobe
          ref="globeRef"
          :world="world"
          :detail="detail"
          :country="country"
          :countries="countries"
          :regions="regions"
          :selected-code="selectedCode"
          :horizontal-offset="globeHorizontalOffset"
          :dark="isDark"
          :auto-rotate="autoRotate"
          @ready="onGlobeReady"
          @select="selectRegion"
        />
      </div>
    </Teleport>
    <ElSkeleton v-else-if="loading" :rows="8" animated class="community-page__placeholder" />
    <ElScrollbar height="100%" class="community-page" view-class="community-page__content">
      <div class="community-page__stage">
        <ElSpace size="small" class="community-page__controls">
          <ElButton
            :icon="autoRotate ? Pause : Play"
            :aria-pressed="autoRotate"
            @click="autoRotate = !autoRotate"
          >
            {{ t(autoRotate ? 'communityMap.pauseRotation' : 'communityMap.rotate') }}
          </ElButton>
          <ElButton :icon="LocateFixed" @click="globeRef?.focus(country ?? undefined)">{{
            t('communityMap.resetView')
          }}</ElButton>
        </ElSpace>
        <div v-if="response" class="community-page__legend">
          <span>{{ t('communityMap.low') }}</span><span class="community-page__gradient" /><span>{{
            t('communityMap.high')
          }}</span>
        </div>
      </div>
      <ElRow justify="end">
        <ElCol :xs="24" :lg="7">
          <ElCard class="community-page__panel">
            <template #header>
              <ElSpace>
                <ElButton
                  :disabled="!country"
                  circle
                  :icon="ArrowLeft"
                  text
                  @click="loadView(null)"
                />
                {{ country ? t('communityMap.subdivisions') : t('communityMap.countries') }}
              </ElSpace>
            </template>
            <ElSkeleton v-if="loading && !response" :rows="8" animated />
            <template v-else>
              <div class="community-page__layout">
                <ElRow :gutter="8">
                  <ElCol :span="12">
                    <ElStatistic :title="t('communityMap.totalHeat')" :value="totalHeat" />
                  </ElCol>
                  <ElCol :span="12">
                    <ElStatistic :title="t('communityMap.activeRegions')" :value="activeRegions" />
                  </ElCol>
                </ElRow>
                <ElAlert
                  v-if="country && !detail"
                  type="info"
                  :closable="false"
                  :title="t('communityMap.regionMapUnavailable')"
                  class="community-page__notice"
                />
                <ElTable
                  :data="ranking"
                  row-key="code"
                  :current-row-key="selectedCode ?? undefined"
                  highlight-current-row
                  :max-height="isCompactViewport ? '' : 'clamp(140px, calc(100dvh - 380px), 560px)'"
                  :empty-text="t('communityMap.noData')"
                  @row-click="onRowClick"
                >
                  <ElTableColumn type="index" width="44" />
                  <ElTableColumn :label="t('communityMap.region')" min-width="80">
                    <template #default="scope">
                      <ElButton link @click.stop="selectRegion(scope.row.code)"
                        >{{ scope.row.name }}<ChevronRight v-if="scope.row.drilldown" :size="14"
                      /></ElButton>
                    </template>
                  </ElTableColumn>
                  <ElTableColumn :label="t('communityMap.heat')" width="120" align="right">
                    <template #default="scope">{{ formatNumber(scope.row.heat) }}</template>
                  </ElTableColumn>
                </ElTable>
              </div>
            </template>
          </ElCard>
        </ElCol>
      </ElRow>
      <ElAlert
        v-if="error"
        type="error"
        :closable="false"
        show-icon
        :title="t('communityMap.loadFailed')"
        class="community-page__error"
      >
        <ElButton link type="primary" @click="loadView(requestedCountry)">{{
          t('communityMap.retry')
        }}</ElButton>
      </ElAlert>
    </ElScrollbar>
  </main>
</template>

<style scoped>
.community-page__shell {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.community-page__globe {
  --community-globe-fade-y: 10%;
  position: absolute;
  inset: 0;
  min-width: 0;
  overflow: hidden;
  pointer-events: auto;

  /* 仅上下淡出，左右保持完整 */
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--community-globe-fade-y),
    #000 calc(100% - var(--community-globe-fade-y)),
    transparent 100%
  );
  mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 var(--community-globe-fade-y),
    #000 calc(100% - var(--community-globe-fade-y)),
    transparent 100%
  );
}

.community-page {
  box-sizing: border-box;
  position: absolute;
  inset: 0;
  z-index: 0;
  height: 100%;
  pointer-events: none;
}

/* 留白必须在滚动内容内，卡片阴影才不会贴着 wrap 的裁剪边界 */
.community-page :deep(.community-page__content) {
  box-sizing: border-box;
  min-height: 100%;
  padding: 24px;
}

.community-page__controls,
.community-page__panel,
.community-page :deep(.el-alert),
.community-page :deep(.el-scrollbar__bar) {
  pointer-events: auto;
}

@media (min-width: 1200px) {
  .community-page__panel {
    display: flex;
    flex-direction: column;
    min-width: 288px;
    max-width: 400px;
    max-height: calc(100dvh - 110px);
  }

  .community-page__panel :deep(.el-card__header) {
    flex: 0 0 auto;
  }

  .community-page__panel :deep(.el-card__body) {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
  }
}

.community-page__controls {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 2;
}

.community-page__layout {
  display: grid;
  row-gap: 16px;
}

.community-page__stage {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.community-page__legend {
  position: absolute;
  left: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.community-page__legend {
  bottom: 16px;
  justify-content: center;
  pointer-events: none;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.community-page__gradient {
  width: 120px;
  height: 6px;
  border-radius: 8px;
  background: linear-gradient(to right, #19b6d2, #62d34c, #e8cb25, #f58a30);
}

.community-page__placeholder {
  box-sizing: border-box;
  padding: 80px 32px;
}

.community-page__error {
  position: absolute;
  bottom: 24px;
  left: 24px;
  max-width: calc(100% - 48px);
}

@media (max-width: 1199px) {
  .community-page__stage {
    position: relative;
    height: clamp(260px, 45vh, 420px);
    margin-bottom: 24px;
  }

  .community-page__controls {
    position: static;
    flex-wrap: wrap;
  }

  .community-page__legend {
    bottom: 0;
    left: 0;
  }

  .community-page__error {
    position: static;
    max-width: none;
    margin-top: 16px;
  }
}
</style>
