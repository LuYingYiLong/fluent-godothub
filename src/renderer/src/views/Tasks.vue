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
  ElCalendar
} from 'element-plus'
import { onMounted, ref } from 'vue'
import { TaskRewardsResponse } from '../../../shared/godothub-task-rewards'
import { getTaskRewards } from '@renderer/api/task-rewards'
import { ZodError } from 'zod'
import log from 'electron-log'
import { CoinsIcon, TrophyIcon } from 'lucide-vue-next'
import { useI18n } from 'vue-i18n'
import CheckInBadgeIcon from '@renderer/assets/icons/check-in-badge.svg'
import { getCheckInStatus } from '@renderer/api/check-in'
import { CheckInStatusResponse } from '@renderer/types/godothub'

const { t } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const taskRewards = ref<TaskRewardsResponse | null>(null)
const checkInStatus = ref<CheckInStatusResponse | null>(null)

async function loadTaskRewards(): Promise<void> {
  try {
    taskRewards.value = await getTaskRewards()
    checkInStatus.value = await getCheckInStatus()
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = ''
      log.error('', error)
    } else {
      errorMessage.value = ''
      log.error('', error)
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => loadTaskRewards())
</script>

<template>
  <ElScrollbar mask="top">
    <ElSkeleton v-if="loading" :rows="5" animated />
    <ElAlert v-else-if="errorMessage" />
    <main v-else-if="taskRewards" class="tasks__page">
      <div class="tasks__tasks-content">
        <ElCard v-if="checkInStatus">
          <template #header>
            <ElRow justify="space-between">
              <ElText size="large" tag="b">{{ t('tasks.actions.checkIn') }}</ElText>
              <ElButton
                :disabled="!checkInStatus.can_check_in"
                :type="checkInStatus.can_check_in ? 'primary' : ''"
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
          <ElCalendar>
            <template #date-cell="{ data }">
              <div class="tasks__calendar-day">
                <img
                  class="tasks__calendar-badge"
                  :src="CheckInBadgeIcon"
                  :draggable="false"
                  aria-hidden="true"
                />
                <p>{{ Number(data.day.split('-')[2]) }}</p>
              </div>
            </template>
          </ElCalendar>
          <ElButton :icon="TrophyIcon" style="width: 100%">
            {{ t('tasks.actions.leaderboards') }}
          </ElButton>
        </ElCard>
        <ElCard v-for="item in taskRewards.items" :key="item.id">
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
              <ElButton :disabled="item.status === 'claimed'" :text="item.status === 'claimed'">
                {{ item.status === 'claimed' ? t('tasks.claimed') : t('tasks.actions.incomplete') }}
              </ElButton>
            </ElCol>
          </ElRow>
        </ElCard>
      </div>
    </main>
  </ElScrollbar>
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

.el-calendar {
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

.tasks__calendar-badge {
  position: absolute;
  top: 0;
  left: 0;
  width: 24px;
  height: 24px;
  pointer-events: none;
  user-select: none;
}
</style>
