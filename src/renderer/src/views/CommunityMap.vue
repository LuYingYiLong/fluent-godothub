<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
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
import { getCommunityMap } from '@renderer/api/godothub'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { buildCommunityRegions, loadCommunityGeometry } from '@renderer/utils/community-map'
import type {
  CommunityGeometry,
  CommunityMapResponse,
  CommunityRegion
} from '@renderer/types/community-map'

const { t, locale } = useI18n()
const { isDark } = useAppSettings()
const world = shallowRef<CommunityGeometry | null>(null)
const detail = shallowRef<CommunityGeometry | null>(null)
const response = shallowRef<CommunityMapResponse | null>(null)
const country = ref<string | null>(null)
const selectedCode = ref<string | null>(null)
const compactViewportQuery = window.matchMedia('(max-width: 1199px)')
const isCompactViewport = ref(compactViewportQuery.matches)
const autoRotate = ref(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
const loading = ref(false)
const error = ref(false)
const globeRef = ref<InstanceType<typeof CommunityGlobe>>()
const responseCache = new Map<string, CommunityMapResponse>()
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
  if (disposed || document.hidden || !response.value) return
  const delay = Math.max(60_000, Date.parse(response.value.next_refresh_at) - Date.now() + 1000)
  refreshTimer = setTimeout(
    () => void loadView(country.value, true),
    Math.min(delay, 2_147_483_647)
  )
}

async function loadView(nextCountry: string | null, force = false): Promise<void> {
  if (disposed) return
  requestedCountry = nextCountry
  const id = ++requestId
  requestController?.abort()
  requestController = new AbortController()
  clearTimeout(refreshTimer)
  loading.value = true
  error.value = false
  try {
    const cached = responseCache.get(nextCountry ?? 'world')
    const fresh = !force && cached && Date.parse(cached.next_refresh_at) > Date.now()
    const [worldGeometry, detailGeometry, data] = await Promise.all([
      world.value ? Promise.resolve(world.value) : loadCommunityGeometry(),
      nextCountry ? loadCommunityGeometry(nextCountry) : Promise.resolve(null),
      fresh
        ? Promise.resolve(cached)
        : getCommunityMap(nextCountry ?? undefined, requestController.signal)
    ])
    if (disposed || id !== requestId) return
    if (!worldGeometry) throw new Error('World geometry is unavailable')
    world.value = worldGeometry
    detail.value = detailGeometry
    response.value = data
    country.value = nextCountry
    selectedCode.value = null
    if (nextCountry) autoRotate.value = false
    responseCache.set(nextCountry ?? 'world', data)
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
  if (document.hidden) return
  if (response.value && Date.parse(response.value.next_refresh_at) <= Date.now()) {
    void loadView(country.value, true)
  } else {
    scheduleRefresh()
  }
}

function onCompactViewportChanged(event: MediaQueryListEvent): void {
  isCompactViewport.value = event.matches
}

onMounted(() => {
  compactViewportQuery.addEventListener('change', onCompactViewportChanged)
  document.addEventListener('visibilitychange', onVisibilityChanged)
  void loadView(null)
})

onBeforeUnmount(() => {
  disposed = true
  requestId++
  requestController?.abort()
  clearTimeout(refreshTimer)
  compactViewportQuery.removeEventListener('change', onCompactViewportChanged)
  document.removeEventListener('visibilitychange', onVisibilityChanged)
})
</script>

<template>
  <main class="community-page__shell">
    <Teleport v-if="world && response" to="#app-background-layer">
      <div class="community-page__globe">
        <CommunityGlobe
          ref="globeRef"
          :world="world"
          :detail="detail"
          :country="country"
          :countries="countries"
          :regions="regions"
          :selected-code="selectedCode"
          :dark="isDark"
          :auto-rotate="autoRotate"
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
                  :max-height="isCompactViewport ? '' : 550"
                  :empty-text="t('communityMap.noData')"
                  @row-click="onRowClick"
                >
                  <ElTableColumn type="index" width="44" />
                  <ElTableColumn :label="t('communityMap.region')" min-width="64">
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
        <ElButton link type="primary" @click="loadView(requestedCountry, true)">{{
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
  --community-globe-offset-x: 0px;
  --community-globe-fade-x: 12%;
  --community-globe-fade-y: 10%;
  position: absolute;
  inset: 0;
  min-width: 0;
  overflow: hidden;
  pointer-events: auto;
  transform: translateX(var(--community-globe-offset-x));
  transition: transform 200ms ease;

  /* 四周淡出：横向和纵向两条遮罩取交集，避免出现硬边 */
  -webkit-mask-image:
    linear-gradient(
      to right,
      transparent 0,
      #000 var(--community-globe-fade-x),
      #000 calc(100% - var(--community-globe-fade-x)),
      transparent 100%
    ),
    linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--community-globe-fade-y),
      #000 calc(100% - var(--community-globe-fade-y)),
      transparent 100%
    );
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(
      to right,
      transparent 0,
      #000 var(--community-globe-fade-x),
      #000 calc(100% - var(--community-globe-fade-x)),
      transparent 100%
    ),
    linear-gradient(
      to bottom,
      transparent 0,
      #000 var(--community-globe-fade-y),
      #000 calc(100% - var(--community-globe-fade-y)),
      transparent 100%
    );
  mask-composite: intersect;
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

.community-page__controls {
  position: absolute;
  top: 24px;
  left: 24px;
  z-index: 2;
}

.community-page__layout {
  display: grid;
  row-gap: 16px;
  margin-bottom: 16px;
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

@media (min-width: 1200px) {
  .community-page__globe {
    /* 右侧卡片占内容区的 7/24；球心对齐侧栏与卡片之间的可见区域 */
    --community-panel-width: calc((100% - var(--app-sidebar-width, 300px) - 48px) * 7 / 24);
    --community-globe-offset-x: calc(
      (var(--app-sidebar-width, 300px) - var(--community-panel-width)) / 2
    );
  }
}

@media (prefers-reduced-motion: reduce) {
  .community-page__globe {
    transition: none;
  }
}

@media (max-width: 1199px) {
  .community-page__globe {
    /* 小屏面板在下方，球心对齐导航栏右侧的内容区中心 */
    --community-globe-offset-x: calc(var(--app-sidebar-width, 300px) / 2);
  }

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
