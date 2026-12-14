<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  ElAlert,
  ElAvatar,
  ElButton,
  ElCard,
  ElDialog,
  ElEmpty,
  ElOption,
  ElSelect,
  ElSegmented,
  ElSkeleton,
  ElSkeletonItem,
  ElTable,
  ElTableColumn,
  ElText
} from 'element-plus'
import type { LeaderboardKind, LeaderboardResponse } from '@shared/godothub/leaderboards'
import { getLeaderboard } from '@renderer/api/leaderboards'
import { getGodothubAuthorImageUrl, getOnlineDurationParts } from '@renderer/utils/utils'

const props = withDefaults(defineProps<{ modelValue?: boolean; initialKind?: LeaderboardKind }>(), {
  modelValue: false
})
const emit = defineEmits<{ 'update:modelValue': [visible: boolean] }>()
const { t, locale } = useI18n()
const router = useRouter()

type LeaderboardGroup = 'checkIn' | 'coins' | 'online'

const groupKinds: Record<LeaderboardGroup, LeaderboardKind[]> = {
  checkIn: ['streak_current', 'check_in_total', 'streak_max'],
  coins: ['coins_current', 'coins_max_held', 'coins_total_earned'],
  online: ['online_month', 'online_year', 'online_all']
}

function groupForKind(kind: LeaderboardKind): LeaderboardGroup {
  if (groupKinds.coins.includes(kind)) return 'coins'
  if (groupKinds.online.includes(kind)) return 'online'
  return 'checkIn'
}

const selectedGroup = ref<LeaderboardGroup>('checkIn')
const selectedKind = ref<LeaderboardKind>('streak_current')
const response = ref<LeaderboardResponse | null>(null)
const loading = ref(false)
const failed = ref(false)
let requestId = 0

const groupOptions = computed(() =>
  (['checkIn', 'coins', 'online'] as const).map((group) => ({
    label: t(`leaderboards.groups.${group}`),
    value: group
  }))
)
const categoryOptions = computed(() =>
  groupKinds[selectedGroup.value].map((kind) => ({
    label: t(`leaderboards.categories.${kind}`),
    value: kind
  }))
)
const periodLabel = computed(() => {
  const data = response.value
  if (!data?.period_year) return ''
  if (data.kind === 'online_month' && data.period_month) {
    return new Intl.DateTimeFormat(locale.value, {
      year: 'numeric',
      month: 'long',
      timeZone: 'UTC'
    }).format(new Date(Date.UTC(data.period_year, data.period_month - 1, 1)))
  }
  if (data.kind === 'online_year') return String(data.period_year)
  return ''
})
const currentAvatar = computed(() => {
  const current = response.value?.current
  return current?.avatar ? getGodothubAuthorImageUrl(current.user_id, current.avatar) : ''
})

function formatNumber(value: number): string {
  return new Intl.NumberFormat(locale.value).format(value)
}

function formatOnlineDuration(seconds: number): string {
  const { days, hours } = getOnlineDurationParts(seconds)
  if (days === 0 && hours === 0) {
    return t(seconds > 0 ? 'duration.lessThanHour' : 'duration.zero')
  }

  const daysText = days > 0 ? t('duration.days', { count: String(days) }, days) : ''
  const hoursText = hours > 0 ? t('duration.hours', { count: String(hours) }, hours) : ''
  if (days === 0) return hoursText
  if (hours === 0) return daysText
  return t('duration.format', { days: daysText, hours: hoursText })
}

function formatValue(value: number): string {
  if (selectedKind.value.startsWith('online_')) return formatOnlineDuration(value)
  if (selectedKind.value.startsWith('streak_')) {
    return t('leaderboards.values.days', { count: formatNumber(value) }, value)
  }
  if (selectedKind.value === 'check_in_total') {
    return t('leaderboards.values.checkIns', { count: formatNumber(value) }, value)
  }
  return t('leaderboards.values.coins', { amount: formatNumber(value) })
}

function avatarUrl(userId: string, avatar: string): string {
  return avatar ? getGodothubAuthorImageUrl(userId, avatar) : ''
}

function onDialogUpdate(visible: boolean): void {
  emit('update:modelValue', visible)
}

async function loadLeaderboard(): Promise<void> {
  const id = ++requestId
  loading.value = true
  failed.value = false
  response.value = null
  try {
    const result = await getLeaderboard(selectedKind.value)
    if (id === requestId) response.value = result
  } catch (error) {
    if (id === requestId) {
      failed.value = true
      console.error('Failed to load leaderboard', error)
    }
  } finally {
    if (id === requestId) loading.value = false
  }
}

function retry(): void {
  void loadLeaderboard()
}

async function openProfile(numberId: number): Promise<void> {
  onDialogUpdate(false)
  await router.push({ name: 'profile', params: { userIdentifier: String(numberId) } })
}

watch(
  [() => props.modelValue, () => props.initialKind],
  ([visible, kind]) => {
    if (!visible || !kind) return
    selectedGroup.value = groupForKind(kind)
    selectedKind.value = kind
  },
  { flush: 'sync' }
)

watch([() => props.modelValue, selectedGroup, selectedKind], ([visible, group, kind]) => {
  if (!visible) {
    requestId++
    return
  }

  if (!groupKinds[group].includes(kind)) {
    selectedKind.value = groupKinds[group][0]
    return
  }

  void loadLeaderboard()
})

onBeforeUnmount(() => {
  requestId++
})
</script>

<template>
  <ElDialog
    class="leaderboard-dialog"
    body-class="leaderboard-dialog__body"
    :model-value="modelValue"
    :title="t('leaderboards.title')"
    width="min(880px, calc(100vw - 32px))"
    align-center
    append-to-body
    @update:model-value="onDialogUpdate"
  >
    <div class="leaderboard-dialog__toolbar">
      <ElSegmented v-model="selectedGroup" :options="groupOptions" />
      <ElSelect v-model="selectedKind" :aria-label="t('leaderboards.category')">
        <ElOption
          v-for="option in categoryOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
        />
      </ElSelect>
    </div>

    <div class="leaderboard-dialog__summary">
      <ElCard v-if="response?.logged_in" shadow="never" class="leaderboard-dialog__current">
        <div class="leaderboard-dialog__current-user">
          <ElAvatar :src="currentAvatar" :size="44">
            {{ response.current?.name.slice(0, 1) || '?' }}
          </ElAvatar>
          <div class="leaderboard-dialog__current-name">
            <ElText tag="b" size="large">{{
              response.current?.name || t('leaderboards.current.you')
            }}</ElText>
            <ElText v-if="response.current" type="info">
              {{ response.current.number_id }}
            </ElText>
          </div>
          <div class="leaderboard-dialog__current-rank">
            <ElText type="info">{{ t('leaderboards.current.yourRank') }}</ElText>
            <ElText v-if="response.current && !response.unranked" tag="b" size="large">
              #{{ formatNumber(response.current.rank) }}
            </ElText>
            <ElText v-else tag="b">{{ t('leaderboards.current.unranked') }}</ElText>
          </div>
        </div>
      </ElCard>
      <ElText
        v-else-if="response && !response.logged_in"
        type="info"
        class="leaderboard-dialog__sign-in"
      >
        {{ t('leaderboards.current.signIn') }}
      </ElText>

      <ElText v-if="periodLabel" type="info" class="leaderboard-dialog__period">
        {{ periodLabel }}
      </ElText>
    </div>

    <div class="leaderboard-dialog__results">
      <ElSkeleton v-if="loading" class="leaderboard-dialog__skeleton" animated>
        <template #template>
          <div class="leaderboard-dialog__skeleton-header">
            <ElSkeletonItem variant="text" />
            <ElSkeletonItem variant="text" />
            <ElSkeletonItem variant="text" />
          </div>
          <div v-for="row in 10" :key="row" class="leaderboard-dialog__skeleton-row">
            <ElSkeletonItem variant="text" />
            <div class="leaderboard-dialog__skeleton-user">
              <ElSkeletonItem variant="circle" />
              <div class="leaderboard-dialog__skeleton-name">
                <ElSkeletonItem variant="text" />
                <ElSkeletonItem variant="text" />
              </div>
            </div>
            <ElSkeletonItem variant="text" />
          </div>
        </template>
      </ElSkeleton>
      <ElAlert
        v-else-if="failed"
        :title="t('leaderboards.loadFailed')"
        type="error"
        :closable="false"
        show-icon
      >
        <ElButton link type="primary" @click="retry">{{ t('leaderboards.retry') }}</ElButton>
      </ElAlert>
      <ElEmpty
        v-else-if="response && response.top.length === 0"
        :description="t('leaderboards.empty')"
      />
      <ElTable v-else-if="response" :data="response.top" row-key="user_id" height="100%">
        <ElTableColumn :label="t('leaderboards.rank')" width="64" align="center">
          <template #default="{ row }">#{{ formatNumber(row.rank) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="t('leaderboards.user')" min-width="200">
          <template #default="{ row }">
            <div class="leaderboard-dialog__user">
              <button
                type="button"
                class="leaderboard-dialog__avatar-mask"
                @click="openProfile(row.number_id)"
              >
                <ElAvatar :src="avatarUrl(row.user_id, row.avatar)" :size="40">
                  {{ row.name.slice(0, 1) || '?' }}
                </ElAvatar>
              </button>
              <div class="leaderboard-dialog__user-name">
                <ElText size="large" tag="b">
                  {{ row.name || row.number_id }}
                </ElText>
                <ElText type="info">{{ row.number_id }}</ElText>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="t('leaderboards.value')" min-width="130" align="right">
          <template #default="{ row }">{{ formatValue(row.value) }}</template>
        </ElTableColumn>
      </ElTable>
    </div>
  </ElDialog>
</template>

<style scoped>
.leaderboard-dialog__toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.leaderboard-dialog__toolbar :deep(.el-segmented) {
  flex: 1;
  min-width: 0;
}

.leaderboard-dialog__toolbar :deep(.el-select) {
  width: 220px;
  flex: 0 1 220px;
}

.leaderboard-dialog__toolbar :deep(.el-segmented__item-label) {
  white-space: nowrap;
}

.leaderboard-dialog__results {
  display: flex;
  flex: 1;
  min-height: 0;
}

.leaderboard-dialog__results :deep(.el-table),
.leaderboard-dialog__skeleton {
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
}

.leaderboard-dialog__skeleton {
  display: flex;
  flex-direction: column;
  overflow: auto;
}

.leaderboard-dialog__skeleton-header,
.leaderboard-dialog__skeleton-row {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) 130px;
  align-items: center;
  gap: 12px;
  padding: 0 12px;
  border-bottom: 1px solid var(--el-border-color-lighter);
}

.leaderboard-dialog__skeleton-header {
  height: 48px;
}

.leaderboard-dialog__skeleton-row {
  flex: 1;
  min-height: 40px;
}

.leaderboard-dialog__skeleton-user {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.leaderboard-dialog__skeleton-user :deep(.el-skeleton__item.is-circle) {
  width: 40px;
  height: 40px;
  flex: 0 0 40px;
}

.leaderboard-dialog__skeleton-name {
  display: grid;
  width: min(160px, 100%);
  gap: 8px;
}

:global(.el-dialog.leaderboard-dialog) {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: min(720px, calc(90vh - 48px));
  min-height: min(600px, calc(90vh - 48px));
  max-height: calc(90vh - 48px);
}

:global(.el-dialog.leaderboard-dialog .leaderboard-dialog__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.leaderboard-dialog__summary {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  margin-bottom: 8px;
}

.leaderboard-dialog__current {
  flex: 0 0 auto;
}

.leaderboard-dialog__current :deep(.el-card__body) {
  padding: 12px 16px;
}

.leaderboard-dialog__current-user,
.leaderboard-dialog__user {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.leaderboard-dialog__avatar-mask {
  padding: 0;
  background-color: transparent;
  border: 0;
  cursor: pointer;
}

.leaderboard-dialog__current-name,
.leaderboard-dialog__user-name {
  display: grid;
  min-width: 0;
}

.leaderboard-dialog__current-rank {
  display: grid;
  margin-left: auto;
  text-align: right;
}

.leaderboard-dialog__user-name :deep(.el-button) {
  justify-content: flex-start;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}

.leaderboard-dialog__sign-in,
.leaderboard-dialog__period {
  display: block;
  margin: 0;
}

@media (max-width: 520px) {
  .leaderboard-dialog__toolbar {
    gap: 8px;
  }

  .leaderboard-dialog__toolbar :deep(.el-select) {
    width: 140px;
    flex-basis: 140px;
  }
}
</style>
