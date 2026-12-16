<script setup lang="ts">
import {
  ElAlert,
  ElScrollbar,
  ElSkeleton,
  ElCard,
  ElRow,
  ElText,
  ElCol,
  ElSpace,
  ElButton,
  ElCalendar,
  ElMessage,
  CalendarInstance,
  CalendarDateType
} from 'element-plus'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { TaskRewardsResponse } from '@shared/godothub/task-rewards'
import { claimTaskReward, getTaskRewards } from '@renderer/api/task-rewards'
import { ZodError } from 'zod'
import log from 'electron-log'
import { ArrowLeftIcon, ArrowRightIcon, CoinsIcon } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import { dailyCheckIn, getCheckInStatus } from '@renderer/api/check-in'
import type { CheckInStatusResponse } from '@shared/godothub/check-in'
import LeaderboardDialog from '@renderer/components/LeaderboardDialog.vue'

const { t } = useI18n()
const router = useRouter()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const taskRewards = ref<TaskRewardsResponse | null>(null)
const checkInStatus = ref<CheckInStatusResponse | null>(null)
const calendar = ref<CalendarInstance>()
const calendarDate = ref(new Date())
const checkingIn = ref(false)
const claimingTaskId = ref<string | null>(null)
const leaderboardDialogVisible = ref(false)
const visibleTasks = computed(() =>
  (taskRewards.value?.items ?? []).filter((item) => item.task_key !== 'daily_check_in')
)

function getLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function isCheckedInDay(day: string): boolean {
  const status = checkInStatus.value
  if (!status) return false
  if (day === getLocalDateKey(new Date())) return status.checked_in_today
  if (!status.last_check_in || status.streak_days <= 0) return false

  const lastCheckIn = new Date(status.last_check_in)
  const targetDate = new Date(`${day}T00:00:00`)
  if (Number.isNaN(lastCheckIn.getTime()) || Number.isNaN(targetDate.getTime())) return false

  // API 暂未提供逐日签到历史，只标记能从连续签到记录确定的日期
  const lastDay = Date.UTC(lastCheckIn.getFullYear(), lastCheckIn.getMonth(), lastCheckIn.getDate())
  const targetDay = Date.UTC(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate())
  const daysBeforeLastCheckIn = Math.round((lastDay - targetDay) / 86_400_000)
  return daysBeforeLastCheckIn >= 0 && daysBeforeLastCheckIn < status.streak_days
}

async function onCheckIn(): Promise<void> {
  if (checkingIn.value || !checkInStatus.value?.can_check_in) return
  checkingIn.value = true
  try {
    const result = await dailyCheckIn()
    checkInStatus.value = result.status
    try {
      taskRewards.value = await getTaskRewards()
    } catch (error) {
      log.warn('Could not refresh task rewards after check-in', error)
    }
  } catch (error) {
    log.error('Daily check-in failed', error)
    ElMessage.error(t('tasks.messages.checkInFailed'))
  } finally {
    checkingIn.value = false
  }
}

async function loadTaskRewards(): Promise<void> {
  try {
    taskRewards.value = await getTaskRewards()
    checkInStatus.value = await getCheckInStatus()
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = t('tasks.messages.loadFailed')
      log.error('Task rewards response validation failed', error)
    } else {
      errorMessage.value = t('tasks.messages.loadFailed')
      log.error('Failed to load task rewards', error)
    }
  } finally {
    loading.value = false
  }
}

async function openTask(item: TaskRewardsResponse['items'][number]): Promise<void> {
  switch (item.task_key) {
    case 'daily_review_work':
      await router.replace({ name: 'home' })
      return
    case 'monthly_publish_work':
      await router.replace({ name: 'upload-work' })
      return
    case 'monthly_update_work': {
      const authStatus = await window.api.auth.getStatus()
      if (!authStatus.user) return
      await router.replace({
        name: 'profile',
        params: { userIdentifier: String(authStatus.user.numberId) }
      })
    }
  }
}

async function handleTaskAction(item: TaskRewardsResponse['items'][number]): Promise<void> {
  if (item.claimable) {
    if (claimingTaskId.value) return
    claimingTaskId.value = item.id
    try {
      const result = await claimTaskReward(item.id)
      taskRewards.value = taskRewards.value
        ? {
            ...taskRewards.value,
            items: taskRewards.value.items.map((task) =>
              task.id === item.id ? { ...task, status: 'claimed', claimable: false } : task
            )
          }
        : null
      ElMessage.success(t('tasks.messages.rewardClaimed', { amount: result.coins }))
      try {
        taskRewards.value = await getTaskRewards()
      } catch (error) {
        log.warn('Could not refresh task rewards after claiming', error)
      }
    } catch (error) {
      log.error('Failed to claim task reward', error)
      ElMessage.error(t('tasks.messages.claimFailed'))
    } finally {
      claimingTaskId.value = null
    }
    return
  }

  await openTask(item)
}

function selectDate(val: CalendarDateType): void {
  if (!calendar.value) return
  calendar.value.selectDate(val)
}

onMounted(() => loadTaskRewards())
</script>

<template>
  <ElScrollbar mask="top">
    <ElSkeleton v-if="loading" :rows="5" animated />
    <ElAlert v-else-if="errorMessage" :title="errorMessage" type="error" show-icon />
    <main v-else-if="taskRewards" class="tasks__page">
      <div class="tasks__tasks-content">
        <ElCard v-if="checkInStatus" shadow="never">
          <template #header>
            <ElRow justify="space-between">
              <ElText size="large" tag="b">{{ t('tasks.actions.checkIn') }}</ElText>
              <!--签到和打开排行榜两用-->
              <ElButton
                :loading="checkingIn"
                :type="checkInStatus.can_check_in ? 'primary' : ''"
                @click="
                  checkInStatus.can_check_in ? onCheckIn() : (leaderboardDialogVisible = true)
                "
              >
                {{
                  checkInStatus.can_check_in
                    ? t('tasks.actions.checkIn')
                    : t('tasks.messages.continuousCheckIn', {
                        days: checkInStatus.total_check_in_days
                      })
                }}
              </ElButton>
            </ElRow>
          </template>
          <ElCalendar ref="calendar" v-model="calendarDate" class="tasks__calendar">
            <template #header="{ date }">
              <ElRow justify="space-between" style="width: 100%">
                <ElButton circle :icon="ArrowLeftIcon" @click="selectDate('prev-month')" />
                <span>{{ date }}</span>
                <ElButton circle :icon="ArrowRightIcon" @click="selectDate('next-month')" />
              </ElRow>
            </template>
            <template #date-cell="{ data }">
              <div class="tasks__calendar-day">
                <span
                  v-if="isCheckedInDay(data.day)"
                  class="tasks__calendar-badge"
                  aria-hidden="true"
                />
                <p>{{ Number(data.day.split('-')[2]) }}</p>
              </div>
            </template>
          </ElCalendar>
        </ElCard>
        <ElCard v-for="item in visibleTasks" :key="item.id" shadow="never">
          <ElRow justify="space-between">
            <ElCol :span="12">
              <ElRow>
                <ElText>{{ item.title }}</ElText>
              </ElRow>
              <ElRow>
                <ElText v-if="item.description" type="info">{{ item.description }}</ElText>
                <ElSpace v-else size="small">
                  <CoinsIcon :size="14" style="color: var(--ds-text-color-secondary)" />
                  <ElText type="info">{{ t('tasks.coins', { amount: item.coins }) }}</ElText>
                </ElSpace>
              </ElRow>
            </ElCol>
            <ElCol :span="12" class="tasks__action">
              <ElButton
                :disabled="item.status === 'claimed'"
                :text="item.status === 'claimed'"
                :type="item.claimable ? 'primary' : undefined"
                :loading="claimingTaskId === item.id"
                @click="handleTaskAction(item)"
              >
                {{
                  item.status === 'claimed'
                    ? t('tasks.claimed')
                    : item.claimable
                      ? t('tasks.actions.claim')
                      : t('tasks.actions.incomplete')
                }}
              </ElButton>
            </ElCol>
          </ElRow>
        </ElCard>
      </div>
    </main>
  </ElScrollbar>
  <LeaderboardDialog v-model="leaderboardDialogVisible" />
</template>

<style scoped>
.tasks__page {
  padding: 24px;
}

.tasks__tasks-content {
  display: grid;
  gap: 8px;
}

.tasks__action {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.tasks__page :deep(.el-calendar-day) {
  padding: 0 !important;
}

.tasks__calendar {
  --el-table-border: 1px solid var(--ds-card-border-color-default);
  background-color: transparent;
}

.tasks__calendar :deep(.el-calendar__header) {
  border-bottom: 0;
  padding: 0 0 8px 0;
}

.tasks__calendar :deep(.el-calendar__body) {
  padding: 0 0 8px 0;
}

.tasks__calendar :deep(.el-calendar-table) {
  border-collapse: separate;
  border-spacing: 0;
  overflow: hidden;
  border-radius: 8px;
  border: 1px solid var(--ds-card-border-color-default);
}

.tasks__calendar :deep(thead) {
  background-color: var(--ds-card-bg-color-default);
}

.tasks__calendar :deep(tbody) {
  background-color: var(--ds-card-bg-color-secondary);
}

.tasks__calendar :deep(td.is-selected) {
  background-color: transparent;
}

.tasks__calendar :deep(.el-calendar-day:hover) {
  background-color: transparent;
}

.tasks__calendar-day {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
}

.tasks__calendar-day p {
  margin: 0;
}

.tasks__calendar-day {
  background-color: transparent;
}

.tasks__calendar-badge {
  position: absolute;
  top: 0;
  left: 0;
  width: 24px;
  height: 24px;
  color: var(--ds-text-color-secondary);
  background-color: currentColor;
  -webkit-mask: url('../assets/icons/check-in-badge.svg') center / contain no-repeat;
  mask: url('../assets/icons/check-in-badge.svg') center / contain no-repeat;
  pointer-events: none;
  user-select: none;
}
</style>
