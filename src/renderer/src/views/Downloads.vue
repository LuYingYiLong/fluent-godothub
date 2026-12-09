<script setup lang="ts">
import { initializeDownloadTasks, useDownloadTasks } from '@renderer/composables/useDownloadTasks'
import {
  ElScrollbar,
  ElCard,
  ElProgress,
  ElText,
  ElButton,
  ElTooltip,
  ElAlert,
  ElEmpty,
  ElSkeleton,
  ElMessage
} from 'element-plus'
import {
  FileIcon,
  FolderOpenIcon,
  PauseIcon,
  PlayIcon,
  RefreshCcwIcon,
  XIcon,
  Trash2Icon
} from 'lucide-vue-next'
import { computed, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { GodotEngineIcon } from 'vue3-simple-icons'
import type { DownloadTask } from '../../../shared/download-task'

const { t, locale } = useI18n()
const downloads = useDownloadTasks()
const route = useRoute()
const { isInitialized, errorMessage } = downloads
const tasks = computed(() =>
  [...downloads.tasks.value].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
)
type TaskAction = 'pause' | 'resume' | 'retry' | 'cancel' | 'remove' | 'showInFolder'
interface ActionButton {
  action: TaskAction
  label: string
  icon: Component
}
const pending = ref(new Map<string, TaskAction>())
const refreshing = ref(false)
let mounted = false
let markingRead = false

async function markVisibleDownloadsRead(): Promise<void> {
  if (
    !mounted ||
    route.path !== '/downloads' ||
    !isInitialized.value ||
    downloads.unreadCount.value === 0 ||
    markingRead
  )
    return
  markingRead = true
  let succeeded = false
  try {
    await downloads.markAllRead()
    succeeded = true
  } catch (error) {
    console.error('Failed to mark download notifications as read', error)
  } finally {
    markingRead = false
  }
  // 请求进行期间可能产生新的下载结果，继续标记；离开路由后不再处理
  if (succeeded) void markVisibleDownloadsRead()
}

watch([() => route.path, isInitialized, downloads.unreadCount], () => {
  void markVisibleDownloadsRead()
})
onMounted(() => {
  mounted = true
  void markVisibleDownloadsRead()
})
onBeforeUnmount(() => {
  mounted = false
})

function actionButtons(task: Readonly<DownloadTask>): ActionButton[] {
  const actions: ActionButton[] = [
    { action: 'showInFolder', label: 'openContainingFolder', icon: FolderOpenIcon }
  ]
  if (task.status === 'downloading' || task.status === 'queued') {
    actions.push({ action: 'pause', label: 'pause', icon: PauseIcon })
  } else if (task.status === 'paused') {
    actions.push({ action: 'resume', label: 'continue', icon: PlayIcon })
  } else if (task.status === 'failed') {
    actions.push({ action: 'retry', label: 'retry', icon: RefreshCcwIcon })
  }
  if (['downloading', 'queued', 'paused'].includes(task.status)) {
    actions.push({ action: 'cancel', label: 'cancel', icon: XIcon })
  } else {
    actions.push({ action: 'remove', label: 'removeRecord', icon: Trash2Icon })
  }
  return actions
}

function percentage(task: Readonly<DownloadTask>): number {
  if (task.status === 'completed') return 100
  if (!task.sizeBytes) return 0
  return Math.min(100, Math.max(0, Math.round((task.receivedBytes / task.sizeBytes) * 100)))
}

function speedText(bytesPerSecond: number): string {
  return `${new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }).format(bytesPerSecond / 1024)} KB/s`
}

async function runAction(id: string, action: TaskAction): Promise<void> {
  if (pending.value.has(id)) return
  pending.value.set(id, action)
  try {
    if (action === 'retry') await downloads.resume(id)
    else await downloads[action](id)
  } catch (error) {
    console.error('Download task action failed', action, error)
    ElMessage.error({ message: t('downloads.messages.actionFailed'), placement: 'top-right' })
  } finally {
    pending.value.delete(id)
  }
}

async function reload(): Promise<void> {
  if (refreshing.value) return
  refreshing.value = true
  try {
    if (isInitialized.value) await downloads.refresh()
    else await initializeDownloadTasks()
  } catch {
    ElMessage.error({ message: t('downloads.messages.loadFailed'), placement: 'top-right' })
  } finally {
    refreshing.value = false
  }
}
</script>

<template>
  <ElScrollbar height="100%">
    <main class="downloads-page">
      <ElAlert
        v-if="errorMessage"
        type="error"
        show-icon
        :title="t('downloads.messages.loadFailed')"
        :description="errorMessage"
        :closable="false"
      >
        <ElButton link type="primary" :loading="refreshing" @click="reload">{{
          t('downloads.actions.retry')
        }}</ElButton>
      </ElAlert>
      <ElSkeleton v-if="!isInitialized && !errorMessage" :rows="3" animated />
      <ElEmpty
        v-else-if="tasks.length === 0 && !errorMessage"
        :description="t('downloads.empty')"
      />
      <ElCard v-for="task in tasks" :key="task.id" shadow="hover">
        <div class="task-grid">
          <GodotEngineIcon
            v-if="task.source.kind === 'engine'"
            :size="28"
            class="task-icon"
            aria-hidden="true"
          />
          <FileIcon v-else :size="28" class="task-icon" aria-hidden="true" />
          <div class="task-main">
            <ElText truncated class="task-name" :title="task.fileName">{{ task.fileName }}</ElText>
            <ElProgress
              v-if="task.status === 'downloading' || task.status === 'queued'"
              :percentage="percentage(task)"
              :indeterminate="
                task.status === 'queued' ||
                (task.sizeBytes === null && task.status === 'downloading')
              "
              :show-text="false"
              :aria-label="t('downloads.progress', { file: task.fileName })"
            />
            <div class="task-meta">
              <ElText size="small" :type="task.status === 'failed' ? 'danger' : 'info'">
                {{ t(`downloads.messages.${task.status}`) }}
              </ElText>
              <ElText v-if="task.status === 'downloading'" size="small" type="info">
                {{ speedText(task.bytesPerSecond) }}
              </ElText>
            </div>
            <ElText
              v-if="task.error"
              size="small"
              type="danger"
              truncated
              class="task-name"
              :title="task.error"
            >
              {{ task.error }}
            </ElText>
          </div>
          <div class="task-actions">
            <ElTooltip
              v-for="button in actionButtons(task)"
              :key="button.action"
              placement="top"
              :content="t(`downloads.actions.${button.label}`)"
            >
              <span>
                <ElButton
                  circle
                  text
                  :icon="button.icon"
                  :aria-label="t(`downloads.actions.${button.label}`)"
                  :loading="pending.get(task.id) === button.action"
                  :disabled="pending.has(task.id)"
                  @click="runAction(task.id, button.action)"
                />
              </span>
            </ElTooltip>
          </div>
        </div>
      </ElCard>
    </main>
  </ElScrollbar>
</template>

<style scoped>
.downloads-page {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 24px;
}

.task-grid {
  display: grid;
  grid-template-columns: 28px minmax(0, 1fr) auto;
  align-items: center;
  width: 100%;
  gap: 12px;
}

.task-main {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.task-name {
  width: 100%;
}

.task-meta {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 4px 12px;
}

.task-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.task-icon {
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .task-grid {
    grid-template-columns: 28px minmax(0, 1fr);
  }

  .task-actions {
    grid-column: 2;
    justify-content: flex-end;
  }
}
</style>
