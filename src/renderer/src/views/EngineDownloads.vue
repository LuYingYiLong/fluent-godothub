<script setup lang="ts">
import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElLink,
  ElOption,
  ElRow,
  ElScrollbar,
  ElSelect,
  ElSkeleton,
  ElTable,
  ElTableColumn,
  ElText
} from 'element-plus'
import log from 'electron-log/renderer'
import prettyBytes from 'pretty-bytes'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import type { EngineReleaseGroup } from '../../../shared/godot-engine'
import type { PlatformInfo } from '../../../shared/platform'
import { ZodError } from 'zod'
import { getEngineCatalog } from '@renderer/api/engine'
import {
  groupEngineBuilds,
  groupEngineSeries,
  pickEngineBuild,
  resolvePlatformTarget,
  selectEngineRelease,
  type EngineBuildGroup
} from '@renderer/utils/engine-downloads'
import { LinuxIcon, MacOsIcon } from 'vue3-simple-icons'
import windowsIconUrl from '@renderer/assets/icons/windows.svg'
import { ArrowDownIcon, DownloadIcon } from 'lucide-vue-next'

const { t, locale } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const latestVersion = ref<string | null>(null)
const releases = shallowRef<EngineReleaseGroup[]>([])
const platformInfo = shallowRef<PlatformInfo | null>(null)
const selectedVersion = ref<string | null>(null)
let requestId = 0

const seriesList = computed(() => groupEngineSeries(releases.value, latestVersion.value))

const selectedSeriesKey = ref<string | null>(null)
const activeSeries = computed(
  () => seriesList.value.find((s) => s.key === selectedSeriesKey.value) ?? null
)
const activeRelease = computed(() => selectEngineRelease(activeSeries.value, selectedVersion.value))
const buildGroups = computed(() => groupEngineBuilds(activeRelease.value?.builds ?? []))

// 初始化时自动选本机平台
const target = computed(() =>
  platformInfo.value
    ? resolvePlatformTarget(platformInfo.value.platform, platformInfo.value.arch)
    : null
)
const recommended = computed(() =>
  target.value ? pickEngineBuild(activeRelease.value?.builds ?? [], target.value) : null
)

watch(
  seriesList,
  (series) => {
    if (!series.some((item) => item.key === selectedSeriesKey.value)) {
      selectedSeriesKey.value = series[0]?.key ?? null
    }
  },
  { immediate: true }
)

watch(
  activeSeries,
  (series) => {
    if (!series?.versions.some((item) => item.version === selectedVersion.value)) {
      selectedVersion.value = series?.versions[0]?.version ?? null
    }
  },
  { immediate: true }
)

function groupTitle(group: EngineBuildGroup): string {
  return group.platform
    ? t(`engineDownloads.platforms.${group.platform}`)
    : t(`engineDownloads.kinds.${group.key}`)
}

async function load(): Promise<void> {
  const id = ++requestId
  loading.value = true
  errorMessage.value = ''
  try {
    const [catalog, platform] = await Promise.all([
      getEngineCatalog(),
      window.api.getPlatformInfo().catch((error: unknown) => {
        log.warn('Failed to get engine platform recommendation', error)
        return null
      })
    ])
    if (id !== requestId) return
    latestVersion.value = catalog.latestVersion
    releases.value = catalog.releases
    platformInfo.value = platform
  } catch (error) {
    if (id !== requestId) return
    if (error instanceof ZodError) {
      errorMessage.value = 'engineDownloads.message.engineCatalogValidationFailed'
      log.error('Engine releases response validation failed', error.issues)
    } else {
      errorMessage.value = 'engineDownloads.message.failedToLoad'
      log.error('Failed to get engine catalog', error)
    }
  } finally {
    if (id === requestId) loading.value = false
  }
}

onMounted(() => void load())
onBeforeUnmount(() => requestId++)
</script>

<template>
  <ElScrollbar height="100%" mask="top" class="engine-downloads-scrollbar">
    <main class="engine-downloads-page">
      <ElSkeleton v-if="loading && releases.length === 0" :rows="5" animated />
      <ElAlert
        v-else-if="errorMessage"
        type="error"
        :title="t(errorMessage)"
        show-icon
        :closable="false"
      />
      <div v-else class="hero-panel">
        <div class="hero-panel-content">
          <ElRow justify="center">
            <h1>{{ t('engineDownloads.downloadNowVersion', { file: recommended?.version }) }}</h1>
          </ElRow>
          <ElRow :gutter="16" justify="center">
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <span
                  class="windows-icon"
                  aria-hidden="true"
                  :style="{ maskImage: `url(${JSON.stringify(windowsIconUrl)})` }"
                />
                <h2>Windows</h2>
                <ElButton
                  :type="target?.platform === 'windows' ? 'primary' : ''"
                  :icon="DownloadIcon"
                  style="width: 100%"
                >
                  {{
                    target?.platform === 'windows'
                      ? t('engineDownloads.actions.recommendSystem')
                      : t('engineDownloads.actions.downloadNow')
                  }}
                </ElButton>
              </ElCard>
            </ElCol>
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <MacOsIcon :size="128" />
                <h2>MacOS</h2>
                <ElButton
                  :type="target?.platform === 'macos' ? 'primary' : ''"
                  :icon="DownloadIcon"
                  style="width: 100%"
                >
                  {{
                    target?.platform === 'macos'
                      ? t('engineDownloads.actions.recommendSystem')
                      : t('engineDownloads.actions.downloadNow')
                  }}
                </ElButton>
              </ElCard>
            </ElCol>
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <LinuxIcon :size="128" />
                <h2>Linux</h2>
                <ElButton
                  :type="target?.platform === 'linux' ? 'primary' : ''"
                  :icon="DownloadIcon"
                  style="width: 100%"
                >
                  {{
                    target?.platform === 'linux'
                      ? t('engineDownloads.actions.recommendSystem')
                      : t('engineDownloads.actions.downloadNow')
                  }}
                </ElButton>
              </ElCard>
            </ElCol>
          </ElRow>
        </div>
        <div class="hero-panel-hint">
          <ElText>
            {{ t('engineDownloads.manuallySelectAnotherPlatform') }}
          </ElText>
          <ArrowDownIcon :size="20" />
        </div>
      </div>
      <ElCard :header="t('engineDownloads.title')">
        <template v-if="seriesList.length">
          <ElForm label-position="top">
            <ElRow :gutter="16">
              <ElCol :xs="24" :sm="12">
                <ElFormItem :label="t('engineDownloads.series')">
                  <ElSelect v-model="selectedSeriesKey">
                    <ElOption
                      v-for="series in seriesList"
                      :key="series.key"
                      :value="series.key"
                      :label="`${series.label}${series.channel === 'stable' ? '' : ` ${series.channel}`}${series.isLatest ? ` (${t('engineDownloads.latest')})` : ''}`"
                    />
                  </ElSelect>
                </ElFormItem>
              </ElCol>
              <ElCol :xs="24" :sm="12">
                <ElFormItem :label="t('engineDownloads.version')">
                  <ElSelect v-model="selectedVersion">
                    <ElOption
                      v-for="release in activeSeries?.versions ?? []"
                      :key="release.version"
                      :value="release.version"
                      :label="release.version"
                    />
                  </ElSelect>
                </ElFormItem>
              </ElCol>
            </ElRow>
          </ElForm>
        </template>
        <ElEmpty v-else-if="!errorMessage" :description="t('engineDownloads.message.noReleases')" />
      </ElCard>
      <ElCard v-for="group in buildGroups" :key="group.key" :header="groupTitle(group)">
        <ElTable :data="group.builds" row-key="fileName">
          <ElTableColumn :label="t('engineDownloads.file')" min-width="240">
            <template #default="{ row }">
              <ElLink :href="row.url" target="_blank" rel="noopener noreferrer">{{
                row.fileName
              }}</ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="arch" :label="t('engineDownloads.arch')" width="110" />
          <ElTableColumn :label="t('engineDownloads.edition')" width="110">
            <template #default="{ row }">{{
              t(`engineDownloads.editions.${row.edition}`)
            }}</template>
          </ElTableColumn>
          <ElTableColumn :label="t('engineDownloads.size')" width="120" align="right">
            <template #default="{ row }">{{ prettyBytes(row.sizeBytes, { locale }) }}</template>
          </ElTableColumn>
        </ElTable>
      </ElCard>
      <ElEmpty
        v-if="activeRelease && buildGroups.length === 0"
        :description="t('engineDownloads.message.noBuilds')"
      />
    </main>
  </ElScrollbar>
</template>

<style scoped>
.engine-downloads-scrollbar {
  /* cqh 以滚动视口高度计算，不受长页面内容高度影响 */
  container-type: size;
}

.engine-downloads-page {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: 24px;
}

.hero-panel {
  --hero-preview-space: 126px;

  display: grid;
  grid-template-rows: 1fr auto;
  gap: 24px;
  min-height: max(0px, calc(100cqh - var(--hero-preview-space)));
}

.hero-panel-content {
  align-self: center;
  width: 100%;
}

.hero-panel-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-bottom: 16px;
}

.hero-panel-hint span,
.hero-panel-hint svg {
  color: var(--ds-text-color-secondary);
}

.hero-download-card {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.windows-icon {
  display: inline-block;
  width: 128px;
  height: 128px;
  color: var(--ds-text-color-primary);
  background-color: currentColor;
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: contain;
}

.hero-download-card h2 {
  justify-self: center;
}
</style>
