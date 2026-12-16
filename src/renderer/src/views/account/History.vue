<script setup lang="ts">
import { clearCommunityHistory, getCommunityHistory, getPlayedWorks } from '@renderer/api/history'
import type {
  CommunityHistoryItem,
  PlayedWork,
  PlayedWorksResponse
} from '@shared/godothub/history'
import { getGodothubWorkImageUrl } from '@renderer/utils/utils'
import type { WorkCardModel } from '@renderer/utils/work-card'
import WorkCard from '@renderer/components/WorkCard.vue'
import {
  ElAlert,
  ElButton,
  ElCard,
  ElEmpty,
  ElMessage,
  ElMessageBox,
  ElSegmented,
  ElSkeleton,
  ElText,
  ElTag
} from 'element-plus'
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Trash2Icon } from 'lucide-vue-next'
import { ZodError } from 'zod'
import log from 'electron-log'

type HistorySection = 'played' | 'community'
type PlayedPeriod = 'month' | 'year' | 'total'

const { t, te, locale } = useI18n()
const section = ref<HistorySection>('played')
const playedPeriod = ref<PlayedPeriod>('month')
const playedWorks = ref<PlayedWorksResponse | null>(null)
const communityHistory = ref<CommunityHistoryItem[]>([])
const playedLoading = ref<boolean>(true)
const communityLoading = ref<boolean>(false)
const clearLoading = ref<boolean>(false)
const playedError = ref<string>('')
const communityError = ref<string>('')
const loadedSections = ref<Set<HistorySection>>(new Set())

const sectionOptions = computed(() => [
  { label: t('history.playHistory'), value: 'played' },
  { label: t('history.topicHistory'), value: 'community' }
])

const periodOptions = computed(() => [
  {
    label: t('history.period.month', { month: playedWorks.value?.current_month ?? '' }),
    value: 'month'
  },
  {
    label: t('history.period.year', { year: playedWorks.value?.current_year ?? '' }),
    value: 'year'
  },
  { label: t('history.period.total'), value: 'total' }
])

const currentPlayedWorks = computed<PlayedWork[]>(() => {
  if (!playedWorks.value) return []
  return playedWorks.value.lists[playedPeriod.value]
})

const workCards = computed<WorkCardModel[]>(() =>
  currentPlayedWorks.value.map((work) => ({
    source: 'godothub',
    id: work.id,
    canonicalPath:
      work.canonicalPath ||
      (work.userIdentifier && work.resourceIdentifier
        ? `/${work.userIdentifier}/${work.resourceIdentifier}`
        : ''),
    title: work.title,
    summary: work.short_description ?? '',
    coverUrl: work.cover_image ? getGodothubWorkImageUrl(work.id, work.cover_image) : '',
    authorName: work.author_name,
    version: work.version
  }))
)

const communityItems = computed(() => communityHistory.value)

function formatSavedAt(timestamp: number): string {
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(timestamp * 1000))
}

function getTopicKindLabel(item: CommunityHistoryItem): string {
  const key = `history.topicKinds.${item.topic.kind}`
  return te(key) ? t(key) : item.topic.kind
}

async function loadPlayedHistory(): Promise<void> {
  playedLoading.value = true
  playedError.value = ''
  try {
    playedWorks.value = await getPlayedWorks()
    loadedSections.value.add('played')
  } catch (error) {
    playedError.value =
      error instanceof ZodError
        ? 'history.messages.validationFailed'
        : 'history.messages.playLoadFailed'
    log.error('Failed to load played works', error)
  } finally {
    playedLoading.value = false
  }
}

async function loadCommunityHistory(): Promise<void> {
  communityLoading.value = true
  communityError.value = ''
  try {
    const response = await getCommunityHistory()
    communityHistory.value = response.data.items
    loadedSections.value.add('community')
  } catch (error) {
    communityError.value =
      error instanceof ZodError
        ? 'history.messages.validationFailed'
        : 'history.messages.communityLoadFailed'
    log.error('Failed to load community history', error)
  } finally {
    communityLoading.value = false
  }
}

async function clearHistory(): Promise<void> {
  if (communityHistory.value.length === 0 || clearLoading.value) return

  try {
    await ElMessageBox.confirm(t('history.clearConfirm.message'), t('history.clearConfirm.title'), {
      type: 'warning',
      confirmButtonText: t('history.clearConfirm.confirm'),
      cancelButtonText: t('actions.cancel')
    })
  } catch {
    return
  }

  clearLoading.value = true
  communityError.value = ''
  try {
    const response = await clearCommunityHistory()
    if (!response.data.deleted) throw new Error('Community history was not cleared')
    communityHistory.value = []
    ElMessage.success(t('history.messages.clearSuccess'))
  } catch (error) {
    log.error('Failed to clear community history', error)
    communityError.value = 'history.messages.clearFailed'
  } finally {
    clearLoading.value = false
  }
}

function retryCurrentSection(): void {
  if (section.value === 'played') void loadPlayedHistory()
  else void loadCommunityHistory()
}

watch(section, (value) => {
  if (loadedSections.value.has(value)) return
  if (value === 'community') void loadCommunityHistory()
})

onMounted(loadPlayedHistory)
</script>

<template>
  <main class="history__page">
    <header class="history__toolbar">
      <ElSegmented v-model="section" :options="sectionOptions" class="history__sections" />
      <ElButton
        v-if="section === 'community'"
        type="danger"
        plain
        :disabled="communityItems.length === 0"
        :loading="clearLoading"
        @click="clearHistory"
      >
        <Trash2Icon />
        {{ t('history.clear') }}
      </ElButton>
    </header>

    <ElAlert
      v-if="section === 'played' && playedError"
      type="error"
      show-icon
      :closable="false"
      :title="t(playedError)"
    >
      <template #default>
        <ElButton link type="primary" @click="retryCurrentSection">{{
          t('history.retry')
        }}</ElButton>
      </template>
    </ElAlert>
    <ElAlert
      v-if="section === 'community' && communityError"
      type="error"
      show-icon
      :closable="false"
      :title="t(communityError)"
    >
      <template #default>
        <ElButton link type="primary" @click="retryCurrentSection">{{
          t('history.retry')
        }}</ElButton>
      </template>
    </ElAlert>

    <section v-if="section === 'played'" class="history__section">
      <ElSegmented
        v-model="playedPeriod"
        :options="periodOptions"
        class="history__periods"
        :disabled="playedLoading"
      />
      <ElSkeleton v-if="playedLoading" :rows="5" animated />
      <div v-else-if="workCards.length" class="history__work-grid">
        <WorkCard v-for="work in workCards" :key="work.id" :work="work" />
      </div>
      <ElEmpty v-else :description="t('history.empty.played')" />
    </section>

    <section v-else class="history__section">
      <ElSkeleton v-if="communityLoading" :rows="5" animated />
      <ElEmpty
        v-else-if="communityItems.length === 0"
        :description="t('history.empty.community')"
      />
      <div v-else class="history__topic-list">
        <ElCard
          v-for="item in communityItems"
          :key="item.topic.id"
          class="history__topic-card"
          shadow="never"
        >
          <div class="history__topic-heading">
            <ElText class="history__topic-title" truncated>{{ item.topic.title }}</ElText>
            <ElTag size="small" effect="plain">{{ getTopicKindLabel(item) }}</ElTag>
          </div>
          <div class="history__topic-meta">
            <ElText v-if="item.topic.author?.name" type="info">
              {{ item.topic.author.name }}
            </ElText>
            <ElText v-if="item.topic.community_slug" type="info">
              {{ item.topic.community_slug }}
            </ElText>
            <ElText v-else-if="item.topic.work_title" type="info">
              {{ item.topic.work_title }}
            </ElText>
            <ElText type="info">{{
              t('history.visitedAt', { date: formatSavedAt(item.saved_at) })
            }}</ElText>
          </div>
        </ElCard>
      </div>
    </section>
  </main>
</template>

<style scoped>
.history__page {
  display: grid;
  align-content: start;
  gap: 16px;
  min-width: 0;
  padding: 24px;
}

.history__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.history__sections {
  width: fit-content;
  min-width: min(320px, 100%);
}

.history__section {
  display: grid;
  align-content: start;
  gap: 12px;
  min-width: 0;
}

.history__periods {
  width: fit-content;
  max-width: 100%;
}

.history__work-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
  gap: 12px;
}

.history__topic-list {
  display: grid;
  gap: 8px;
}

.history__topic-card :deep(.el-card__body) {
  display: grid;
  gap: 8px;
}

.history__topic-heading,
.history__topic-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.history__topic-heading {
  justify-content: space-between;
}

.history__topic-title {
  min-width: 0;
  font-weight: 600;
}

.history__topic-meta {
  flex-wrap: wrap;
  justify-content: space-between;
}

@media (max-width: 600px) {
  .history__page {
    padding: 16px;
  }

  .history__toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .history__sections {
    width: 100%;
  }

  .history__toolbar > .el-button {
    align-self: flex-end;
  }
}
</style>
