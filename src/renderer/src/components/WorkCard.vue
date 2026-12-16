<script setup lang="ts">
import type { WorkCardData } from '@renderer/types/godothub'
import { toGodothubWorkCard, type WorkCardModel } from '@renderer/utils/work-card'
import {
  ElAlert,
  ElCard,
  ElDialog,
  ElDivider,
  ElEmpty,
  ElMessage,
  ElRow,
  ElScrollbar,
  ElSkeleton,
  ElTable,
  ElTableColumn,
  ElTag,
  ElText,
  ElTimeline,
  ElTimelineItem,
  ElTooltip
} from 'element-plus'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter, type RouteLocationRaw } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { BookmarkMinusIcon, HistoryIcon, PencilIcon, SendIcon } from 'lucide-vue-next'
import type {
  WorkVersionHistoryChange,
  WorkVersionHistoryResponse
} from '@shared/godothub/work-submission'
import { getWorkVersionHistory } from '@renderer/api/work-upload'
import { removeSavedWork } from '@renderer/api/works'
import { formatLocalizedDate } from '@renderer/utils/utils.js'
import prettyBytes from 'pretty-bytes'
import log from 'electron-log'

const props = withDefaults(
  defineProps<{
    work: WorkCardData | WorkCardModel
    onlyCover?: boolean
    showActions?: boolean
    showRemoveBookmark?: boolean
  }>(),
  { onlyCover: false, showActions: false, showRemoveBookmark: false }
)
const emit = defineEmits<{
  click: [work: WorkCardData | WorkCardModel]
  bookmarkRemoved: [workId: string]
}>()
const { t, te, locale } = useI18n()
const router = useRouter()
const card = computed(() => ('source' in props.work ? props.work : toGodothubWorkCard(props.work)))
const coverPlaceholder = computed(() => Array.from(card.value.title.trim())[0] || '?')
const canRemoveBookmark = computed(() => props.showRemoveBookmark)
const coverUrl = ref('')
const triedFallback = ref<boolean>(false)
const dialogVisiable = ref<boolean>(false)
const removingBookmark = ref<boolean>(false)
const versionHistoryLoading = ref<boolean>(false)
const versionHistory = ref<WorkVersionHistoryResponse | null>(null)
const versionHistoryErrorMessage = ref<string>('')

watch(
  () => [card.value.source, card.value.id, card.value.coverUrl, card.value.fallbackCoverUrl],
  () => {
    coverUrl.value = card.value.coverUrl || card.value.fallbackCoverUrl || ''
    triedFallback.value = !card.value.coverUrl
  },
  { immediate: true }
)

watch(dialogVisiable, (newDialogVisiable) => {
  if (newDialogVisiable === false) return
  loadVersionHistory()
})

async function loadVersionHistory(): Promise<void> {
  versionHistoryLoading.value = true
  versionHistoryErrorMessage.value = ''
  versionHistory.value = null
  try {
    versionHistory.value = await getWorkVersionHistory({ workId: props.work.id })
  } catch (error) {
    log.error('Failed to load work version history', error)
    versionHistoryErrorMessage.value = t('workCard.versionHistoryLoadFailed')
  } finally {
    versionHistoryLoading.value = false
  }
}

function editUnpublishedDraft(): void {
  if (card.value.source !== 'godothub' || card.value.publicationState !== 'unpublishedDraft') return

  void router.push({ name: 'upload-work', query: { workId: card.value.id } })
}

async function handleRemoveBookmark(): Promise<void> {
  if (!canRemoveBookmark.value || removingBookmark.value) return

  removingBookmark.value = true
  try {
    const result = await removeSavedWork(card.value.id)
    if (result.bookmarked) throw new Error('The work is still bookmarked')
    emit('bookmarkRemoved', card.value.id)
  } catch (error) {
    log.error('Failed to remove saved work', error)
    ElMessage.error({ message: t('workCard.removeBookmarkFailed'), placement: 'top-right' })
  } finally {
    removingBookmark.value = false
  }
}

function getHistoryFieldLabel(change: WorkVersionHistoryChange): string {
  const field = change.field || change.action || ''
  const translationKey = `workCard.historyFields.${field}`
  return te(translationKey) ? t(translationKey) : field || t('workCard.unknownField')
}

const hiddenHistoryFields = new Set(['oss_key'])

function getVisibleHistoryChanges(changes: WorkVersionHistoryChange[]): WorkVersionHistoryChange[] {
  return changes.filter((change) => !hiddenHistoryFields.has(change.field || change.action || ''))
}

function parseSerializedHistoryValue(value: unknown): unknown {
  if (typeof value !== 'string') return value

  const normalizedValue = value.trim()
  if (!normalizedValue) return ''

  try {
    return JSON.parse(normalizedValue)
  } catch {
    return value
  }
}

function getHistoryStringList(value: unknown): string[] {
  const parsedValue = parseSerializedHistoryValue(value)
  if (Array.isArray(parsedValue)) return parsedValue.map(String)
  if (typeof parsedValue !== 'string') return []

  const normalizedValue = parsedValue
    .trim()
    .replace(/^\[|\]$/gu, '')
    .trim()
  return normalizedValue ? normalizedValue.split(/\s+/u) : []
}

function translateHistoryValue(key: string, value: string): string {
  const translationKey = `workCard.${key}.${value}`
  return te(translationKey) ? t(translationKey) : value
}

function formatHistoryList(values: string[]): string {
  if (values.length < 2) return values[0] || ''

  try {
    return new Intl.ListFormat(locale.value, { style: 'long', type: 'conjunction' }).format(values)
  } catch {
    return values.join(', ')
  }
}

function formatHistoryValue(value: unknown, field?: string | null): string {
  if (value === null || value === undefined || value === '') return t('workCard.emptyValue')

  const stringValue = typeof value === 'string' ? value : String(value)
  const parsedValue = parseSerializedHistoryValue(value)
  if (parsedValue === null) return t('workCard.emptyValue')

  if (field === 'status') return translateHistoryValue('historyStatuses', stringValue)
  if (field === 'category') return translateHistoryValue('historyCategories', stringValue)
  if (
    field === 'allow_legacy_versions' ||
    field === 'web_thread_support' ||
    field === 'china_available' ||
    field === 'international_available'
  ) {
    const enabled = value === true || stringValue === 'true'
    return t(enabled ? 'workCard.enabled' : 'workCard.disabled')
  }

  if (field === 'cover_image') return t('workCard.coverSet')

  if (field === 'package_size') {
    const size = Number(value)
    return Number.isFinite(size) && size >= 0
      ? prettyBytes(size, { locale: locale.value })
      : stringValue
  }

  if (field === 'screenshots' || field === 'package_files') {
    const count = getHistoryStringList(value).length
    return t(field === 'screenshots' ? 'workCard.screenshotCount' : 'workCard.fileCount', { count })
  }

  if (field === 'classification_ids') {
    const count = getHistoryStringList(value).length
    return t('workCard.classificationCount', { count })
  }

  if (field === 'package_manifest') {
    const packages = parsedValue
    if (Array.isArray(packages)) {
      const labels = packages
        .map((entry) => {
          if (!entry || typeof entry !== 'object') return ''
          const packageEntry = entry as { label?: unknown; fileName?: unknown }
          return String(packageEntry.label || packageEntry.fileName || '')
        })
        .filter(Boolean)
      return t('workCard.packageSummary', {
        count: packages.length,
        labels: formatHistoryList(labels)
      })
    }
  }

  if (field === 'compatibility_range') {
    const range = parsedValue
    if (range && typeof range === 'object') {
      const compatibility = range as { min?: unknown; max?: unknown }
      const min = typeof compatibility.min === 'string' ? compatibility.min : ''
      const max = typeof compatibility.max === 'string' ? compatibility.max : ''
      if (min && max) return t('workCard.compatibilityRange', { min, max })
      if (min) return t('workCard.minimumCompatibility', { version: min })
      if (max) return t('workCard.maximumCompatibility', { version: max })
    }
  }

  if (field === 'presentation') {
    const presentation = parsedValue
    if (presentation && typeof presentation === 'object') {
      const data = presentation as {
        orientation?: unknown
        screenshotOrientation?: unknown
        inputMethods?: unknown
        requiredInputMethods?: unknown
      }
      const parts: string[] = []
      const orientation = data.orientation || data.screenshotOrientation
      if (typeof orientation === 'string') {
        parts.push(translateHistoryValue('historyOrientations', orientation))
      }
      const methods =
        Array.isArray(data.requiredInputMethods) && data.requiredInputMethods.length
          ? data.requiredInputMethods
          : Array.isArray(data.inputMethods)
            ? data.inputMethods
            : []
      for (const method of methods) {
        if (typeof method === 'string') {
          parts.push(translateHistoryValue('historyInputMethods', method))
        }
      }
      if (parts.length) return formatHistoryList(parts)
    }
  }

  if (field === 'china_price_credit' || field === 'international_price_credit') {
    return t('workCard.creditAmount', { amount: stringValue })
  }

  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return stringValue

  try {
    return JSON.stringify(value, null, 2) ?? String(value)
  } catch {
    return String(value)
  }
}

function formatHistoryDate(value: string): string {
  return formatLocalizedDate(value, locale.value, { format: 'dateTime' })
}

function handleCoverError(): void {
  const fallback = card.value.fallbackCoverUrl
  if (!triedFallback.value && fallback && fallback !== coverUrl.value) {
    triedFallback.value = true
    coverUrl.value = fallback
  } else {
    coverUrl.value = ''
  }
}

const detailsRoute = computed<RouteLocationRaw>(() => {
  const segments = card.value.canonicalPath.split('/').filter(Boolean)
  if (card.value.source === 'godot') {
    const [prefix, userIdentifier, slug] = segments
    if (segments.length !== 3 || prefix !== 'asset' || !userIdentifier || !slug) {
      return { name: 'home' }
    }
    return {
      name: 'catalog-work-details',
      params: { userIdentifier, slug }
    }
  }

  const [userIdentifier, slug] = segments
  if (segments.length !== 2 || !userIdentifier || !slug) return { name: 'home' }

  return { name: 'work-details', params: { userIdentifier, slug } }
})

const handleRouterLink = (): void => {
  if (card.value.publicationState === 'unpublishedDraft') {
    editUnpublishedDraft()
  } else {
    emit('click', props.work)
  }
}
</script>

<template>
  <RouterLink
    :to="detailsRoute"
    class="work-card"
    :class="{ 'work-card--only-cover': onlyCover }"
    draggable="false"
    @dragstart.prevent
    @click="handleRouterLink"
  >
    <ElCard class="work-card__panel" shadow="hover">
      <div class="work-card__cover-frame">
        <img
          v-if="coverUrl"
          class="work-card__cover"
          :src="coverUrl"
          :alt="card.title"
          draggable="false"
          @error="handleCoverError"
        />
        <div
          v-else
          class="work-card__cover-placeholder"
          role="img"
          :aria-label="t('workCard.noCover')"
        >
          {{ coverPlaceholder }}
        </div>
        <ElTag
          v-if="card.publicationState"
          class="work-card__cover-status"
          :type="card.publicationState === 'updateUnderReview' ? 'info' : 'warning'"
          size="small"
        >
          {{ t(`workCard.states.${card.publicationState}`) }}
        </ElTag>
        <div
          v-if="showActions || canRemoveBookmark"
          class="work-card__cover-actions"
          @click.stop.prevent
        >
          <ElTooltip
            v-if="showActions && card.publicationState === 'unpublishedDraft'"
            :content="t('actions.edit')"
            placement="left"
          >
            <button type="button" class="work-card__image-action" @click="editUnpublishedDraft">
              <PencilIcon />
            </button>
          </ElTooltip>
          <ElTooltip
            v-if="showActions && card.publicationState === 'unpublishedDraft'"
            :content="t('actions.submitForReview')"
            placement="left"
          >
            <button type="button" class="work-card__image-action"><SendIcon /></button>
          </ElTooltip>
          <ElTooltip v-if="showActions" :content="t('actions.changeHistory')" placement="left">
            <button type="button" class="work-card__image-action" @click="dialogVisiable = true">
              <HistoryIcon />
            </button>
          </ElTooltip>
          <ElTooltip
            v-if="canRemoveBookmark"
            :content="t('workCard.removeBookmark')"
            placement="left"
          >
            <button
              type="button"
              class="work-card__image-action"
              :disabled="removingBookmark"
              :aria-label="t('workCard.removeBookmark')"
              @click.stop.prevent="handleRemoveBookmark"
            >
              <BookmarkMinusIcon />
            </button>
          </ElTooltip>
        </div>
      </div>
      <div v-if="!onlyCover" class="work-card__footer">
        <ElRow>
          <ElText tag="b" size="large" :line-clamp="1">{{ card.title }}</ElText>
        </ElRow>
        <ElRow class="work-card__summary-row" align="top">
          <ElText class="work-card__summary" type="info" :line-clamp="2">{{ card.summary }}</ElText>
        </ElRow>
        <ElRow v-if="card.authorName || card.version" justify="space-between">
          <ElText v-if="card.authorName" type="info">{{ card.authorName }}</ElText>
          <ElText v-if="card.version" type="info">{{ `v${card.version}` }}</ElText>
        </ElRow>
      </div>
    </ElCard>
  </RouterLink>
  <ElDialog
    v-if="showActions"
    v-model="dialogVisiable"
    class="work-card__history-dialog"
    body-class="work-card__history-dialog-body"
    :title="t('actions.changeHistory')"
    width="min(960px, calc(100vw - 32px))"
    align-center
    append-to-body
  >
    <ElScrollbar height="100%" always mask="top" class="work-card__history-content">
      <ElSkeleton v-if="versionHistoryLoading" :rows="5" animated />
      <ElAlert
        v-else-if="versionHistoryErrorMessage"
        type="error"
        show-icon
        :closable="false"
        :title="versionHistoryErrorMessage"
      />
      <ElEmpty
        v-else-if="versionHistory && versionHistory.items.length === 0"
        :description="t('workCard.versionHistoryEmpty')"
      />
      <ElTimeline v-else-if="versionHistory">
        <ElTimelineItem
          v-for="item in versionHistory.items"
          :key="item.id"
          :timestamp="formatHistoryDate(item.created)"
          placement="top"
        >
          <ElText tag="h3" class="work-card__history-version">
            {{ t('workCard.historyVersion', { version: item.history_version }) }}
          </ElText>
          <ElTable
            v-if="getVisibleHistoryChanges(item.changed_info).length"
            :data="getVisibleHistoryChanges(item.changed_info)"
            class="work-card__history-table"
          >
            <ElTableColumn :label="t('workCard.change')" min-width="130">
              <template #default="{ row }">{{ getHistoryFieldLabel(row) }}</template>
            </ElTableColumn>
            <ElTableColumn :label="t('workCard.old')" min-width="180">
              <template #default="{ row }">
                <div class="work-card__history-value">
                  {{ formatHistoryValue(row.old_value, row.field || row.action) }}
                </div>
              </template>
            </ElTableColumn>
            <ElTableColumn :label="t('workCard.new')" min-width="180">
              <template #default="{ row }">
                <div class="work-card__history-value">
                  {{ formatHistoryValue(row.new_value, row.field || row.action) }}
                </div>
              </template>
            </ElTableColumn>
          </ElTable>
          <ElDivider v-else>{{ t('workCard.noFieldChanges') }}</ElDivider>
        </ElTimelineItem>
      </ElTimeline>
    </ElScrollbar>
  </ElDialog>
</template>

<style scoped>
.work-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 240px;
  color: inherit;
  text-decoration: none;
}

.work-card--only-cover {
  height: 100%;
  min-height: 0;
}

.work-card:focus-visible {
  outline: 2px solid var(--ds-accent-fill-color-default);
  outline-offset: 2px;
}

.work-card__panel {
  --el-card-padding: 0;

  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-card--only-cover .work-card__panel {
  display: flex;
  flex-direction: column;
}

.work-card__panel :deep(.el-card__header) {
  flex-shrink: 0;
}

.work-card__panel :deep(.el-card__body) {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.work-card--only-cover .work-card__panel :deep(.el-card__body) {
  flex: 1;
  padding: 0;
}

.work-card__cover {
  display: block;
  flex-shrink: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.work-card__cover-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px 8px 0 0;
}

.work-card--only-cover .work-card__cover-frame {
  flex: 1;
  min-height: 0;
  aspect-ratio: auto;
  border-radius: 8px;
}

.work-card__cover-status {
  position: absolute;
  top: 8px;
  left: 8px;
}

.work-card__cover-actions {
  position: absolute;
  right: 8px;
  top: 8px;
  display: grid;
  gap: 4px;
  visibility: hidden;
  pointer-events: none;
  transform: translate(4px, -4px);
  transition:
    transform 250ms ease,
    visibility 0s linear 250ms;
}

.work-card__cover-frame:hover .work-card__cover-actions,
.work-card:hover .work-card__cover-actions,
.work-card__cover-frame:focus-within .work-card__cover-actions,
.work-card:focus-visible .work-card__cover-actions {
  visibility: visible;
  pointer-events: auto;
  transform: translate(0, 0);
  transition-delay: 0s;
}

.work-card__image-action {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--ds-card-border-color-default);
  border-radius: 4px;
  color: var(--ds-text-on-accent-color-primary);
  background-color: var(--ds-control-on-image-fill-color-default);
  cursor: pointer;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  opacity: 0;
  transition: opacity 250ms ease;
}

.work-card__cover-frame:hover .work-card__image-action,
.work-card:hover .work-card__image-action,
.work-card__cover-frame:focus-within .work-card__image-action,
.work-card:focus-visible .work-card__image-action {
  opacity: 1;
}

.work-card__footer {
  box-sizing: border-box;
  display: grid;
  flex: 1;
  grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 4px;
  min-width: 0;
  min-height: 0;
  padding: 8px 10px 10px;
}

.work-card__summary-row {
  min-width: 0;
  min-height: 0;
  align-content: start;
  align-items: flex-start;
  overflow: hidden;
}

.work-card__summary {
  min-width: 0;
  max-width: 100%;
  align-self: flex-start;
  overflow-wrap: anywhere;
}

.work-card__cover-placeholder {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  background: var(--el-fill-color-light);
  color: var(--el-text-color-secondary);
  font-size: clamp(40px, 8vw, 72px);
  font-weight: 600;
  user-select: none;
}

.work-card__history-content {
  flex: 1;
  min-height: 0;
}

:global(.el-dialog.work-card__history-dialog) {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: min(720px, calc(90vh - 48px));
  min-height: min(480px, calc(100vh - 48px));
  max-height: calc(100vh - 48px);
}

:global(.el-dialog.work-card__history-dialog .work-card__history-dialog-body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.work-card__history-version {
  margin: 0 0 12px;
  font-size: var(--el-font-size-medium);
}

.work-card__history-table {
  width: 100%;
  margin-bottom: 8px;
}

.work-card__history-value {
  overflow: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
