<script setup lang="ts">
import { sendCreatorTip } from '@renderer/api/creator-tips'
import { getUserWallet } from '@renderer/api/wallet'
import BuyCreditsDialog from '@renderer/components/BuyCreditsDialog.vue'
import type { CreatorTipResponse, CreatorTipTargetType } from '@shared/godothub-creator-tips'
import type { UserWalletResponse } from '@shared/godothub-wallet'
import {
  ElAlert,
  ElButton,
  ElDialog,
  ElInputNumber,
  ElRow,
  ElSkeleton,
  ElText,
  ElCard,
  ElSpace
} from 'element-plus'
import log from 'electron-log/renderer'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { TicketIcon } from 'lucide-vue-next'

const props = defineProps<{
  modelValue: boolean
  targetType: CreatorTipTargetType
  targetId: string
  targetName: string
}>()

const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  success: [result: CreatorTipResponse, wallet: UserWalletResponse | null]
}>()

const { t } = useI18n()
const wallet = ref<UserWalletResponse | null>(null)
const walletLoading = ref(false)
const walletError = ref('')
const submitting = ref(false)
const submitError = ref('')
const result = ref<CreatorTipResponse | null>(null)
const rechargeDialogVisible = ref(false)
const creditAmount = ref(10)
const creditBalance = computed(() => wallet.value?.balances.credit ?? 0)
const insufficientCredits = computed(() => creditAmount.value > creditBalance.value)
const canSubmit = computed(
  () =>
    Boolean(wallet.value) &&
    !walletLoading.value &&
    !submitting.value &&
    !result.value &&
    creditAmount.value > 0 &&
    Number.isInteger(creditAmount.value) &&
    !insufficientCredits.value
)

let activeIdempotencyKey: string | null = null

async function loadWallet(): Promise<void> {
  walletLoading.value = true
  walletError.value = ''
  try {
    wallet.value = await getUserWallet()
  } catch (error) {
    walletError.value = 'creatorTip.walletLoadFailed'
    log.error('Failed to load wallet for creator tip', error)
  } finally {
    walletLoading.value = false
  }
}

async function submitTip(): Promise<void> {
  if (!canSubmit.value) return

  submitting.value = true
  submitError.value = ''
  activeIdempotencyKey ??= crypto.randomUUID()
  try {
    const response = await sendCreatorTip({
      targetType: props.targetType,
      targetId: props.targetId,
      creditAmount: creditAmount.value,
      idempotencyKey: activeIdempotencyKey
    })
    activeIdempotencyKey = null
    result.value = response
    let refreshedWallet: UserWalletResponse | null = null
    try {
      wallet.value = await getUserWallet()
      refreshedWallet = wallet.value
    } catch (error) {
      log.warn('Creator tip succeeded but wallet refresh failed', error)
    }
    emit('success', response, refreshedWallet)
  } catch (error) {
    submitError.value = 'creatorTip.sendFailed'
    log.error('Failed to send creator tip', error)
  } finally {
    submitting.value = false
  }
}

function close(): void {
  if (submitting.value) return
  emit('update:modelValue', false)
}

watch(creditAmount, () => {
  if (!submitting.value) activeIdempotencyKey = null
})

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) return
    result.value = null
    submitError.value = ''
    void loadWallet()
  }
)

watch(
  () => [props.targetType, props.targetId],
  () => {
    activeIdempotencyKey = null
    result.value = null
    submitError.value = ''
  }
)
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    :title="t('creatorTip.title')"
    width="min(460px, calc(100vw - 32px))"
    append-to-body
    :close-on-click-modal="!submitting"
    :close-on-press-escape="!submitting"
    :show-close="!submitting"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElSkeleton v-if="walletLoading && !wallet" :rows="3" animated />
    <ElAlert
      v-else-if="walletError"
      :title="t(walletError)"
      type="error"
      :closable="false"
      show-icon
    >
      <ElButton :loading="walletLoading" @click="loadWallet">{{ t('creatorTip.retry') }}</ElButton>
    </ElAlert>
    <div v-else-if="wallet" class="creator-tip-dialog__content">
      <ElCard shadow="never">
        <div class="creator-tip-dialog__balance">
          <ElSpace>
            <TicketIcon />
            <ElText>{{ t('creatorTip.balance') }}</ElText>
          </ElSpace>
          <ElText tag="b">{{ creditBalance }} {{ t('creatorTip.creditUnit') }}</ElText>
        </div>
      </ElCard>
      <ElRow align="middle" class="creator-tip-dialog__amount-row">
        <ElText>{{ t('creatorTip.amount') }}</ElText>
        <ElInputNumber
          v-model="creditAmount"
          :min="1"
          :step="1"
          :precision="0"
          :disabled="submitting || creditBalance < 1 || Boolean(result)"
          controls-position="right"
          style="width: 100%"
        >
          <template #prefix><TicketIcon /></template>
          <template #suffix>{{ t('creatorTip.creditUnit') }}</template>
        </ElInputNumber>
      </ElRow>
      <ElAlert
        v-if="creditBalance < 1"
        :title="t('creatorTip.noCredits')"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElAlert
        v-else-if="insufficientCredits && !result"
        :title="t('creatorTip.insufficientCredits')"
        type="warning"
        :closable="false"
        show-icon
      />
      <ElAlert
        v-if="submitError"
        :title="t(submitError)"
        type="error"
        :closable="false"
        show-icon
      />
      <ElAlert
        v-if="result"
        :title="
          t('creatorTip.successMessage', {
            name: result.recipient.name,
            credits: result.credit_amount,
            points: result.creator_point_amount
          })
        "
        type="success"
        :closable="false"
        show-icon
      />
    </div>
    <BuyCreditsDialog v-model="rechargeDialogVisible" @paid="loadWallet" />
    <template #footer>
      <div class="creator-tip-dialog__footer">
        <ElButton
          v-if="wallet?.recharge_enabled && !result"
          :disabled="submitting"
          @click="rechargeDialogVisible = true"
        >
          {{ t('wallet.recharge.title') }}
        </ElButton>
        <ElSpace>
          <ElButton :disabled="submitting" @click="close">
            {{ result ? t('creatorTip.done') : t('actions.cancel') }}
          </ElButton>
          <ElButton
            v-if="!result"
            type="primary"
            :loading="submitting"
            :disabled="!canSubmit"
            @click="submitTip"
          >
            {{ t('creatorTip.confirm') }}
          </ElButton>
        </ElSpace>
      </div>
    </template>
  </ElDialog>
</template>

<style scoped>
.creator-tip-dialog__content {
  display: grid;
  gap: 8px;
}

.creator-tip-dialog__balance {
  display: flex;
  justify-content: space-between;
}

.creator-tip-dialog__amount-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 12px;
}

.creator-tip-dialog__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
</style>
