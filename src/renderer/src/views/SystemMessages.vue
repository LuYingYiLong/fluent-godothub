<script setup lang="ts">
import {
  ElAlert,
  ElCard,
  ElScrollbar,
  ElSkeleton,
  ElRow,
  ElText,
  ElButton,
  ElEmpty,
  ElSpace,
  ElTag
} from 'element-plus'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { SystemMessagesResponse } from '../../../shared/godothub-system-messages'
import { getSystemMessages } from '@renderer/api/system-messages'
import { useEngagementSummary } from '@renderer/composables/useEngagementSummary'
import { useI18n } from 'vue-i18n'
import { formatLocalizedDate } from '@renderer/utils/utils'
import { RefreshCwIcon } from 'lucide-vue-next'

const { t, locale } = useI18n()
const engagement = useEngagementSummary()
const { errorMessage: summaryErrorMessage } = engagement
const messages = ref<SystemMessagesResponse | null>(null)
const loading = ref(true)
const refreshing = ref(false)
const errorMessage = ref('')
const summaryRefreshFailed = ref(false)
let disposed = false

async function loadMessages(): Promise<void> {
  if (disposed || refreshing.value) return
  refreshing.value = true
  loading.value = true
  errorMessage.value = ''
  summaryRefreshFailed.value = false
  // 初始化只读取主进程快照；即使摘要不可用，消息列表仍可独立加载
  await engagement.initialize().catch(() => undefined)
  if (disposed) {
    refreshing.value = false
    return
  }
  const userId = engagement.userId.value
  try {
    const result = await getSystemMessages()
    if (!disposed) messages.value = result
  } catch {
    if (!disposed) errorMessage.value = 'systemMessages.messages.loadFailed'
  } finally {
    if (!disposed) loading.value = false
    // 列表请求结束后再读取 summary。离页后也同步同一账号已发生的读取结果
    if (userId ? engagement.userId.value === userId : !disposed) {
      try {
        await engagement.refresh()
      } catch {
        if (!disposed) summaryRefreshFailed.value = true
      }
    }
    refreshing.value = false
  }
}

async function retrySummary(): Promise<void> {
  if (disposed || refreshing.value) return
  refreshing.value = true
  summaryRefreshFailed.value = false
  try {
    await engagement.refresh()
  } catch {
    if (!disposed) summaryRefreshFailed.value = true
  } finally {
    refreshing.value = false
  }
}

onMounted(() => void loadMessages())
onBeforeUnmount(() => {
  disposed = true
})
</script>

<template>
  <ElScrollbar height="100%" mask="top">
    <main class="message-page">
      <div>
        <ElButton :icon="RefreshCwIcon" :loading="refreshing" @click="loadMessages">
          {{ t('actions.refresh') }}
        </ElButton>
      </div>
      <ElSkeleton v-if="loading && !messages" :rows="5" animated />
      <ElAlert
        v-if="errorMessage"
        type="error"
        :closable="false"
        show-icon
        :title="t(errorMessage)"
      >
        <ElButton link type="primary" :disabled="refreshing" @click="loadMessages">
          {{ t('systemMessages.actions.retry') }}
        </ElButton>
      </ElAlert>
      <ElAlert
        v-if="summaryRefreshFailed || summaryErrorMessage"
        type="warning"
        :closable="false"
        show-icon
        :title="t('systemMessages.messages.summaryFailed')"
      >
        <ElButton link type="primary" :disabled="refreshing" @click="retrySummary">
          {{ t('systemMessages.actions.retry') }}
        </ElButton>
      </ElAlert>
      <template v-if="messages">
        <ElEmpty v-if="messages.items.length === 0" :description="t('systemMessages.empty')" />
        <ElCard v-for="item in messages.items" :key="item.id">
          <ElRow justify="space-between" align="middle" class="message-page__header">
            <ElSpace wrap>
              <ElText tag="b" class="message-page__title">{{ item.title }}</ElText>
              <ElTag v-if="item.unread" size="small">{{ t('systemMessages.unread') }}</ElTag>
            </ElSpace>
            <ElText type="info" size="small">
              {{ formatLocalizedDate(item.created, locale, { format: 'dateTime' }) }}
            </ElText>
          </ElRow>
          <ElText type="info" class="message-page__body">{{ item.body }}</ElText>
        </ElCard>
      </template>
    </main>
  </ElScrollbar>
</template>

<style scoped>
.message-page {
  display: grid;
  gap: 12px;
  min-width: 0;
  padding: 24px;
}

.message-page__header {
  gap: 8px 16px;
  margin-bottom: 8px;
}

.message-page__title,
.message-page__body {
  overflow-wrap: anywhere;
  user-select: text;
}

.message-page__body {
  display: block;
  white-space: pre-wrap;
}
</style>
