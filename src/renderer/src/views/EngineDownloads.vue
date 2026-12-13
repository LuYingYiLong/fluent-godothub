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
const platforms = [
  { id: 'windows', name: 'Windows', icon: null },
  { id: 'macos', name: 'macOS', icon: MacOsIcon },
  { id: 'linux', name: 'Linux', icon: LinuxIcon }
] as const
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
const exportTemplatesLabel = computed(() => {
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
  <ElScrollbar height="100%" mask="top" class="engine-downloads">
    <ElSkeleton v-if="loading && releases.length === 0" :rows="5" animated />
    <ElAlert
      v-else-if="errorMessage"
      type="error"
      :title="t(errorMessage)"
      show-icon
      :closable="false"
    />
    <main v-else class="engine-downloads__content">
      <div class="engine-downloads__hero">
        <div class="engine-downloads__intro">
          <ElRow justify="center">
            <h1>{{ t('engineDownloads.downloadNowVersion', { file: recommended?.version }) }}</h1>
          </ElRow>
          <div class="engine-downloads__platforms">
            <ElCard
              v-for="platform in platforms"
              :key="platform.id"
              class="engine-downloads__card"
              shadow="hover"
            >
              <div class="engine-downloads__platform">
                <span
                  v-if="platform.id === 'windows'"
                  class="engine-downloads__icon engine-downloads__icon--windows"
                  aria-hidden="true"
                  :style="{ maskImage: `url(${JSON.stringify(windowsIconUrl)})` }"
                />
                <component
                  :is="platform.icon"
                  v-else
                  class="engine-downloads__icon"
                  aria-hidden="true"
                />
                <h2 class="engine-downloads__name">{{ platform.name }}</h2>
                <ElButton
                  class="engine-downloads__action"
                  :type="target?.platform === platform.id ? 'primary' : ''"
                  :icon="DownloadIcon"
                  :loading="pendingFileName === heroBuilds[platform.id]?.fileName"
                  :disabled="isBuildActionDisabled(heroBuilds[platform.id])"
                  @click="downloadEngine(heroBuilds[platform.id])"
                >
                  {{ heroActionLabel(heroBuilds[platform.id], platform.id) }}
                </ElButton>
              </div>
            </ElCard>
          </div>
          <ElRow class="engine-downloads__templates" justify="center">
            <ElLink
              :disabled="!exportTemplatesBuild || pendingFileName !== null"
              @click="downloadEngine(exportTemplatesBuild)"
            >
              {{ exportTemplatesLabel }}
            </ElLink>
          </ElRow>
        </div>
        <div class="engine-downloads__hint">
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
          <ElTableColumn :label="t('engineDownloads.file')" min-width="128">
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
.engine-downloads__content,
.engine-downloads__hero,
.engine-downloads__intro {
  grid-template-columns: minmax(0, 1fr);
}

.engine-downloads__content > * {
  min-width: 0;
}

.engine-downloads {
  /* cqh 以滚动视口高度计算，不受长页面内容高度影响 */
  container: downloads / size;
}

.engine-downloads__content {
  display: grid;
  gap: 16px;
  min-width: 0;
  padding: clamp(12px, 4cqw, 24px);
}

.engine-downloads__hero {
  --hero-preview-space: 124px;

  display: grid;
  grid-template-rows: 1fr auto;
  gap: 24px;
  min-height: max(0px, calc(100cqh - var(--hero-preview-space)));
}

.engine-downloads__intro {
  align-self: center;
  width: 100%;
  display: grid;
  gap: 8px;
}

.engine-downloads__intro h1 {
  width: 100%;
  text-align: center;
}

.engine-downloads__templates {
  width: 100%;
  text-align: center;
}

.engine-downloads__hint {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-bottom: 16px;
  text-align: center;
}

.engine-downloads__hint span,
.engine-downloads__hint svg {
  color: var(--ds-text-color-secondary);
}

.engine-downloads__subtitle {
  margin-top: 0;
  margin-bottom: 12px;
}

.engine-downloads__platforms {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  width: min(100%, 960px);
  justify-self: center;
}

.engine-downloads__card {
  display: flex;
  flex-direction: column;
}

.engine-downloads__card :deep(.el-card__body) {
  flex: 1;
}

.engine-downloads__platform {
  display: grid;
  justify-items: center;
  align-items: center;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto 1fr;
  gap: 16px;
  height: 100%;
}

.engine-downloads__icon {
  width: clamp(72px, 11cqw, 128px);
  aspect-ratio: 1;
  height: auto;
}

.engine-downloads__icon--windows {
  background-color: currentColor;
  mask: center / contain no-repeat;
}

.engine-downloads__name {
  margin: 0;
  font-size: clamp(16px, 2.2cqw, 20px);
}

.engine-downloads__action {
  width: 100%;
  min-width: 0;
  height: 100%;
  min-height: 32px;
  padding: 6px 8px;
  white-space: normal;
  overflow-wrap: anywhere;
  line-height: 1.4;
}

@container downloads (max-width: 700px) {
  .engine-downloads__platforms {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }

  .engine-downloads__platform {
    grid-template-columns: auto 1fr minmax(0, 48%);
    grid-template-rows: auto;
    justify-items: start;
    gap: 12px;
  }

  .engine-downloads__icon {
    width: 44px;
  }

  .engine-downloads__intro h1 {
    font-size: 22px;
  }

  .engine-downloads__action {
    height: auto;
  }
}

@container downloads (max-width: 400px) {
  .engine-downloads__platform {
    grid-template-columns: auto 1fr;
  }

  .engine-downloads__action {
    grid-column: 1 / -1;
  }
}
</style>
