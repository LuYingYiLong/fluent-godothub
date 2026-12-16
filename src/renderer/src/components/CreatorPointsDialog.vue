<script setup lang="ts">
import {
  getCreatorCommission,
  getCreatorMembershipIncome,
  getReceivedCreatorTips,
  updateCreatorCommission
} from '@renderer/api/creator-points'
import type {
  CreatorCommissionResponse,
  CreatorTipsReceivedResponse,
  MembershipIncomeResponse
} from '@shared/godothub/creator-points'
import {
  ElAlert,
  ElButton,
  ElDialog,
  ElInputNumber,
  ElPagination,
  ElSegmented,
  ElTable,
  ElTableColumn,
  ElText
} from 'element-plus'
import log from 'electron-log/renderer'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

type IncomeSource = 'support' | 'community-income'
type MembershipTableRow = Record<string, unknown> & { __creatorPointsRowKey: string }

const props = withDefaults(defineProps<{ modelValue?: boolean }>(), {
  modelValue: false
})
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
const { t, te, locale } = useI18n()

const incomeSourceOptions = computed<Array<{ label: string; value: IncomeSource }>>(() => [
  {
    label: t('wallet.creatorPoints.support'),
    value: 'support'
  },
  {
    label: t('wallet.creatorPoints.communityIncome'),
    value: 'community-income'
  }
])

const selectedIncomeSource = ref<IncomeSource>('support')
const currentPage = ref(1)
const pageSize = 30
const tipsResponse = ref<CreatorTipsReceivedResponse | null>(null)
const membershipResponse = ref<MembershipIncomeResponse | null>(null)
const incomeLoading = ref(false)
const incomeError = ref('')

const commission = ref<CreatorCommissionResponse | null>(null)
const commissionDraft = ref(5)
const commissionLoading = ref(false)
const commissionSaving = ref(false)
const commissionError = ref('')
const commissionSaved = ref(false)

let incomeRequestId = 0
let commissionRequestId = 0

const canSaveCommission = computed(
  () =>
    commission.value !== null &&
    commissionDraft.value !== commission.value.percent &&
    Number.isInteger(commissionDraft.value) &&
    commissionDraft.value >= 5 &&
    commissionDraft.value <= 30 &&
    !commissionSaving.value
)

const membershipRows = computed<MembershipTableRow[]>(() =>
  (membershipResponse.value?.data.items ?? []).map((item, index) => {
    const row =
      typeof item === 'object' && item !== null && !Array.isArray(item)
        ? (item as Record<string, unknown>)
        : { value: item }

    return { ...row, __creatorPointsRowKey: String(index) }
  })
)

const membershipColumns = computed(() => {
  const keys = new Set<string>()
  for (const row of membershipRows.value) {
    for (const key of Object.keys(row)) {
      if (key !== '__creatorPointsRowKey') keys.add(key)
    }
  }
  return [...keys]
})

function formatNumber(value: number): string {
  return new Intl.NumberFormat(locale.value).format(value)
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat(locale.value, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date)
}

function formatSource(type: string, id: string): string {
  const sourceKey = `wallet.creatorPoints.sources.${type}`
  const sourceName = te(sourceKey) ? t(sourceKey) : type
  return id ? `${sourceName} (${id})` : sourceName
}

function formatMembershipColumn(key: string): string {
  const translationKey = `wallet.creatorPoints.columns.${key}`
  return te(translationKey) ? t(translationKey) : key.replaceAll('_', ' ')
}

function formatMembershipValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'number') return formatNumber(value)
  if (typeof value === 'object') return JSON.stringify(value) ?? String(value)
  return String(value)
}

function membershipRowKey(row: MembershipTableRow): string {
  return row.__creatorPointsRowKey
}

async function loadIncome(): Promise<void> {
  const requestId = ++incomeRequestId
  const source = selectedIncomeSource.value
  incomeLoading.value = true
  incomeError.value = ''

  try {
    if (source === 'support') {
      const response = await getReceivedCreatorTips({ page: currentPage.value, perPage: pageSize })
      if (requestId === incomeRequestId) tipsResponse.value = response
    } else {
      const response = await getCreatorMembershipIncome('credit')
      if (requestId === incomeRequestId) membershipResponse.value = response
    }
  } catch (error) {
    if (requestId === incomeRequestId) {
      incomeError.value = 'wallet.creatorPoints.messages.loadFailed'
      log.error('Failed to load creator point income', error)
    }
  } finally {
    if (requestId === incomeRequestId) incomeLoading.value = false
  }
}

async function loadCommission(): Promise<void> {
  const requestId = ++commissionRequestId
  commissionLoading.value = true
  commissionError.value = ''
  commissionSaved.value = false

  try {
    const response = await getCreatorCommission()
    if (requestId !== commissionRequestId) return
    commission.value = response
    commissionDraft.value = response.percent
  } catch (error) {
    if (requestId === commissionRequestId) {
      commissionError.value = 'wallet.creatorPoints.messages.commissionLoadFailed'
      log.error('Failed to load creator commission', error)
    }
  } finally {
    if (requestId === commissionRequestId) commissionLoading.value = false
  }
}

async function saveCommission(): Promise<void> {
  if (!canSaveCommission.value) return

  commissionSaving.value = true
  commissionError.value = ''
  commissionSaved.value = false
  try {
    const response = await updateCreatorCommission(commissionDraft.value)
    commission.value = { percent: response.percent }
    commissionDraft.value = response.percent
    commissionSaved.value = true
  } catch (error) {
    commissionError.value = 'wallet.creatorPoints.messages.commissionUpdateFailed'
    log.error('Failed to update creator commission', error)
  } finally {
    commissionSaving.value = false
  }
}

function retryIncome(): void {
  void loadIncome()
}

function retryCommission(): void {
  void loadCommission()
}

watch(selectedIncomeSource, () => {
  currentPage.value = 1
})

watch(commissionDraft, () => {
  commissionSaved.value = false
})

watch([() => props.modelValue, selectedIncomeSource, currentPage], ([visible]) => {
  if (!visible) {
    incomeRequestId++
    return
  }
  void loadIncome()
})

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      void loadCommission()
    } else {
      commissionRequestId++
    }
  }
)

onBeforeUnmount(() => {
  incomeRequestId++
  commissionRequestId++
})
</script>

<template>
  <ElDialog
    class="creator-points-dialog"
    body-class="creator-points-dialog__dialog-body"
    :model-value="props.modelValue"
    :title="t('wallet.creatorPoints.title')"
    width="min(900px, calc(100vw - 32px))"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="creator-points-dialog__content">
      <ElAlert
        type="info"
        show-icon
        :title="t('wallet.creatorPoints.description')"
        :closable="false"
      />

      <div class="creator-points-dialog__commission">
        <div class="creator-points-dialog__commission-label">
          <ElText>{{ t('wallet.creatorPoints.minimumCommission') }}</ElText>
          <ElText type="info">{{ t('wallet.creatorPoints.commissionHint') }}</ElText>
        </div>
        <ElInputNumber
          v-model="commissionDraft"
          :min="5"
          :max="30"
          :step="1"
          :precision="0"
          :disabled="commissionLoading || commissionSaving || !commission"
          controls-position="right"
        >
          <template #suffix>%</template>
        </ElInputNumber>
        <ElButton
          type="primary"
          :loading="commissionSaving"
          :disabled="!canSaveCommission"
          @click="saveCommission"
        >
          {{ t('wallet.creatorPoints.saveCommission') }}
        </ElButton>
      </div>
      <ElAlert
        v-if="commissionError"
        type="error"
        show-icon
        :title="t(commissionError)"
        :closable="false"
      >
        <ElButton text type="primary" :loading="commissionLoading" @click="retryCommission">
          {{ t('wallet.creatorPoints.retry') }}
        </ElButton>
      </ElAlert>
      <ElText
        v-else-if="commissionSaved"
        type="success"
        class="creator-points-dialog__saved-message"
      >
        {{ t('wallet.creatorPoints.messages.commissionSaved') }}
      </ElText>

      <ElSegmented v-model="selectedIncomeSource" :options="incomeSourceOptions" />

      <ElAlert v-if="incomeError" type="error" show-icon :title="t(incomeError)" :closable="false">
        <ElButton text type="primary" :loading="incomeLoading" @click="retryIncome">
          {{ t('wallet.creatorPoints.retry') }}
        </ElButton>
      </ElAlert>

      <div class="creator-points-dialog__results">
        <ElTable
          v-if="selectedIncomeSource === 'support'"
          v-loading="incomeLoading"
          :data="tipsResponse?.items ?? []"
          row-key="id"
          height="100%"
          :empty-text="t('wallet.creatorPoints.emptyTips')"
        >
          <ElTableColumn :label="t('wallet.creatorPoints.columns.date')" min-width="160">
            <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="t('wallet.creatorPoints.columns.sender')" min-width="150">
            <template #default="{ row }">
              <div class="creator-points-dialog__sender">
                <ElText>{{ row.sender.name || row.sender.number_id }}</ElText>
                <ElText type="info">{{ row.sender.number_id }}</ElText>
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn :label="t('wallet.creatorPoints.columns.source')" min-width="170">
            <template #default="{ row }">{{
              formatSource(row.source.type, row.source.id)
            }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="t('wallet.creatorPoints.columns.creditAmount')"
            min-width="120"
            align="right"
          >
            <template #default="{ row }">{{ formatNumber(row.credit_amount) }}</template>
          </ElTableColumn>
          <ElTableColumn
            :label="t('wallet.creatorPoints.columns.pointAmount')"
            min-width="130"
            align="right"
          >
            <template #default="{ row }">{{ formatNumber(row.creator_point_amount) }}</template>
          </ElTableColumn>
        </ElTable>

        <ElTable
          v-else
          v-loading="incomeLoading"
          :data="membershipRows"
          :row-key="membershipRowKey"
          height="100%"
          :empty-text="t('wallet.creatorPoints.emptyCommunityIncome')"
        >
          <ElTableColumn
            v-for="column in membershipColumns"
            :key="column"
            :prop="column"
            :label="formatMembershipColumn(column)"
            min-width="140"
          >
            <template #default="{ row }">{{ formatMembershipValue(row[column]) }}</template>
          </ElTableColumn>
        </ElTable>
      </div>

      <ElPagination
        v-if="selectedIncomeSource === 'support' && (tipsResponse?.total_items ?? 0) > pageSize"
        :current-page="currentPage"
        :page-size="pageSize"
        :total="tipsResponse?.total_items ?? 0"
        layout="prev, pager, next, total"
        @current-change="currentPage = $event"
      />
    </div>
  </ElDialog>
</template>

<style scoped>
.creator-points-dialog__content {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
}

.creator-points-dialog__commission {
  display: flex;
  align-items: center;
  gap: 12px;
}

.creator-points-dialog__commission-label {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 4px;
}

.creator-points-dialog__saved-message {
  margin-top: -8px;
}

.creator-points-dialog__results {
  display: flex;
  flex: 1;
  min-height: 0;
}

.creator-points-dialog__results :deep(.el-table) {
  width: 100%;
  height: 100%;
  flex: 1;
  min-height: 0;
}

.creator-points-dialog__sender {
  display: grid;
  min-width: 0;
}

:global(.el-dialog.creator-points-dialog) {
  display: flex;
  box-sizing: border-box;
  height: min(720px, calc(80vh - 48px));
  min-height: min(520px, calc(80vh - 48px));
  max-height: calc(80vh - 48px);
  flex-direction: column;
}

:global(.el-dialog.creator-points-dialog .creator-points-dialog__dialog-body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

@media (max-width: 600px) {
  .creator-points-dialog__commission {
    flex-wrap: wrap;
  }

  .creator-points-dialog__commission-label {
    flex-basis: 100%;
  }

  :global(.el-dialog.creator-points-dialog) {
    min-height: min(460px, calc(80vh - 48px));
  }
}
</style>
