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
  ElMessage,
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
import type { EngineBuild, EnginePlatform, EngineReleaseGroup } from '@shared/godot-engine'
import type { DownloadTask } from '@shared/download-task'
import type { PlatformInfo } from '@shared/platform'
import { ZodError } from 'zod'
import { getEngineCatalog } from '@renderer/api/engine'
import { getPlatformInfo } from '@renderer/api/platform'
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
import { useDownloadTasks } from '@renderer/composables/useDownloadTasks'

const { t, locale } = useI18n()
const downloads = useDownloadTasks()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const latestVersion = ref<string | null>(null)
const releases = shallowRef<EngineReleaseGroup[]>([])
const platformInfo = shallowRef<PlatformInfo | null>(null)
const selectedVersion = ref<string | null>(null)
const pendingFileName = ref<string | null>(null)
let requestId = 0

const seriesList = computed(() => groupEngineSeries(releases.value, latestVersion.value))

const selectedSeriesKey = ref<string | null>(null)
const activeSeries = computed(
  () => seriesList.value.find((s) => s.key === selectedSeriesKey.value) ?? null
)
const activeRelease = computed(() => selectEngineRelease(activeSeries.value, selectedVersion.value))
const buildGroups = computed(() => groupEngineBuilds(activeRelease.value?.builds ?? []))
const exportTemplatesBuild = computed(
  () => activeRelease.value?.builds.find((build) => build.kind === 'export_templates') ?? null
)
const exportTemplatesTask = computed(() =>
  exportTemplatesBuild.value ? taskForBuild(exportTemplatesBuild.value) : undefined
)
const exportTemplatesLabel = computed(() => {
  if (exportTemplatesTask.value) return taskStatusLabel(exportTemplatesTask.value.status)
  if (exportTemplatesBuild.value && pendingFileName.value === exportTemplatesBuild.value.fileName) {
    return t('engineDownloads.actions.creating')
  }
  return t('engineDownloads.actions.downloadExportTemplates')
})

// 初始化时自动选本机平台
const target = computed(() =>
  platformInfo.value
    ? resolvePlatformTarget(platformInfo.value.platform, platformInfo.value.arch)
    : null
)
const recommended = computed(() =>
  target.value ? pickEngineBuild(activeRelease.value?.builds ?? [], target.value) : null
)

function pickForHost(host: 'win32' | 'darwin' | 'linux'): EngineBuild | null {
  return pickEngineBuild(
    activeRelease.value?.builds ?? [],
    resolvePlatformTarget(host, platformInfo.value?.arch)
  )
}

const heroBuilds = computed(() => ({
  windows: pickForHost('win32'),
  macos: pickForHost('darwin'),
  linux: pickForHost('linux')
}))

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

function formatArch(arch: string): string {
  return arch === 'unknown' ? '—' : arch
}

// 表格插槽的行是 ElTable 的 DefaultRow，这里只依赖 fileName
type BuildRef = Pick<EngineBuild, 'fileName'>

function asBuildRef(row: unknown): BuildRef {
  return row as BuildRef
}

function taskForBuild(build: BuildRef): DownloadTask | undefined {
  const release = activeRelease.value
  if (!release) return undefined

  const task = downloads.tasks.value.find(
    (item) =>
      item.source.kind === 'engine' &&
      item.source.version === release.version &&
      item.fileName === build.fileName
  )
  // 失败/取消的任务视为不存在，允许重新下载
  if (!task || task.status === 'failed' || task.status === 'canceled') return undefined
  return task
}

function taskStatusLabel(status: DownloadTask['status']): string {
  switch (status) {
    case 'queued':
      return t('engineDownloads.actions.queued')
    case 'downloading':
      return t('engineDownloads.actions.downloading')
    case 'paused':
      return t('engineDownloads.actions.paused')
    case 'completed':
      return t('engineDownloads.actions.downloaded')
    default:
      return t('engineDownloads.actions.download')
  }
}

function buildActionLabel(build: BuildRef): string {
  const task = taskForBuild(build)
  return task ? taskStatusLabel(task.status) : t('engineDownloads.actions.download')
}

function isBuildActionDisabled(build: BuildRef | null | undefined): boolean {
  if (!build) return true
  return taskForBuild(build) !== undefined || pendingFileName.value === build.fileName
}

function heroActionLabel(build: EngineBuild | null, platform: EnginePlatform): string {
  const task = build ? taskForBuild(build) : undefined
  if (task) return taskStatusLabel(task.status)

  return target.value?.platform === platform
    ? t('engineDownloads.actions.recommendSystem')
    : t('engineDownloads.actions.downloadNow')
}

async function load(): Promise<void> {
  const id = ++requestId
  loading.value = true
  errorMessage.value = ''
  try {
    const [catalog, platform] = await Promise.all([
      getEngineCatalog(),
      getPlatformInfo().catch((error: unknown) => {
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

async function downloadEngine(build: BuildRef | null | undefined): Promise<void> {
  const release = activeRelease.value
  if (!release || !build || pendingFileName.value !== null) return

  pendingFileName.value = build.fileName
  try {
    await downloads.createEngine({
      version: release.version,
      channel: release.channel,
      fileName: build.fileName
    })
    ElMessage.success({
      message: t('engineDownloads.message.downloadStarted', { file: build.fileName }),
      placement: 'top-right'
    })
  } catch (error) {
    log.error('Failed to create engine download', error)
    ElMessage.error({
      message: t('engineDownloads.message.downloadFailed'),
      placement: 'top-right'
    })
  } finally {
    pendingFileName.value = null
  }
}

onMounted(() => void load())
onBeforeUnmount(() => requestId++)
</script>

<template>
  <ElScrollbar height="100%" mask="top" class="engine-downloads-scrollbar">
    <ElSkeleton v-if="loading && releases.length === 0" :rows="5" animated />
    <ElAlert
      v-else-if="errorMessage"
      type="error"
      :title="t(errorMessage)"
      show-icon
      :closable="false"
    />
    <main v-else class="engine-downloads-page">
      <div class="hero-panel">
        <div class="hero-panel-content">
          <ElRow justify="center">
            <h1>{{ t('engineDownloads.downloadNowVersion', { file: recommended?.version }) }}</h1>
          </ElRow>
          <ElRow :gutter="16" justify="center">
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <div class="hero-download-card-content">
                  <span
                    class="windows-icon"
                    aria-hidden="true"
                    :style="{ maskImage: `url(${JSON.stringify(windowsIconUrl)})` }"
                  />
                  <h2>Windows</h2>
                  <ElButton
                    class="hero-download-card-action"
                    :type="target?.platform === 'windows' ? 'primary' : ''"
                    :icon="DownloadIcon"
                    :loading="pendingFileName === heroBuilds.windows?.fileName"
                    :disabled="isBuildActionDisabled(heroBuilds.windows)"
                    @click="downloadEngine(heroBuilds.windows)"
                  >
                    {{ heroActionLabel(heroBuilds.windows, 'windows') }}
                  </ElButton>
                </div>
              </ElCard>
            </ElCol>
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <div class="hero-download-card-content">
                  <MacOsIcon :size="128" />
                  <h2>MacOS</h2>
                  <ElButton
                    class="hero-download-card-action"
                    :type="target?.platform === 'macos' ? 'primary' : ''"
                    :icon="DownloadIcon"
                    :loading="pendingFileName === heroBuilds.macos?.fileName"
                    :disabled="isBuildActionDisabled(heroBuilds.macos)"
                    @click="downloadEngine(heroBuilds.macos)"
                  >
                    {{ heroActionLabel(heroBuilds.macos, 'macos') }}
                  </ElButton>
                </div>
              </ElCard>
            </ElCol>
            <ElCol :span="6">
              <ElCard class="hero-download-card" shadow="hover">
                <div class="hero-download-card-content">
                  <LinuxIcon :size="128" />
                  <h2>Linux</h2>
                  <ElButton
                    class="hero-download-card-action"
                    :type="target?.platform === 'linux' ? 'primary' : ''"
                    :icon="DownloadIcon"
                    :loading="pendingFileName === heroBuilds.linux?.fileName"
                    :disabled="isBuildActionDisabled(heroBuilds.linux)"
                    @click="downloadEngine(heroBuilds.linux)"
                  >
                    {{ heroActionLabel(heroBuilds.linux, 'linux') }}
                  </ElButton>
                </div>
              </ElCard>
            </ElCol>
          </ElRow>
          <ElRow class="hero-export-templates-row" justify="center">
            <ElLink
              :disabled="isBuildActionDisabled(exportTemplatesBuild)"
              :underline="false"
              @click="downloadEngine(exportTemplatesBuild)"
            >
              {{ exportTemplatesLabel }}
            </ElLink>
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
      <div v-for="group in buildGroups" :key="group.key" :header="groupTitle(group)">
        <h2 class="engine-downloads__subtitle">{{ groupTitle(group) }}</h2>

        <ElTable :data="group.builds" row-key="fileName">
          <ElTableColumn :label="t('engineDownloads.file')" min-width="240">
            <template #default="{ row }">
              <ElLink v-if="pendingFileName === row.fileName" :disabled="true" size="small">
                {{ t('engineDownloads.actions.creating') }}
              </ElLink>
              <ElLink v-else-if="taskForBuild(asBuildRef(row))" :disabled="true" size="small">
                {{ row.fileName }} ({{ buildActionLabel(asBuildRef(row)) }})
              </ElLink>
              <ElLink v-else @click="downloadEngine(asBuildRef(row))">{{ row.fileName }}</ElLink>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="t('engineDownloads.arch')" width="110">
            <template #default="{ row }">{{ formatArch(row.arch) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="t('engineDownloads.edition')" width="110">
            <template #default="{ row }">{{
              t(`engineDownloads.editions.${row.edition}`)
            }}</template>
          </ElTableColumn>
          <ElTableColumn :label="t('engineDownloads.size')" width="120" align="right">
            <template #default="{ row }">{{ prettyBytes(row.sizeBytes, { locale }) }}</template>
          </ElTableColumn>
        </ElTable>
      </div>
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
  --hero-preview-space: 124px;

  display: grid;
  grid-template-rows: 1fr auto;
  gap: 24px;
  min-height: max(0px, calc(100cqh - var(--hero-preview-space)));
}

.hero-panel-content {
  align-self: center;
  width: 100%;
  display: grid;
  gap: 8px;
}

.hero-panel-content h1 {
  width: 100%;
  text-align: center;
}

.hero-export-templates-row {
  width: 100%;
  text-align: center;
}

.hero-panel-hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-bottom: 16px;
  text-align: center;
}

.hero-panel-hint span,
.hero-panel-hint svg {
  color: var(--ds-text-color-secondary);
}

.engine-downloads__subtitle {
  margin-top: 0;
  margin-bottom: 12px;
}

.hero-download-card {
  width: 100%;
}

.hero-download-card-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
}

.hero-download-card-action {
  align-self: stretch;
}

.windows-icon {
  display: block;
  flex: 0 0 128px;
  width: 128px;
  height: 128px;
  color: var(--ds-text-color-primary);
  background-color: currentColor;
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: contain;
}

.hero-download-card h2 {
  width: 100%;
  text-align: center;
}
</style>
