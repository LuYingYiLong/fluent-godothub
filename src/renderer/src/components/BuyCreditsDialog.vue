<script setup lang="ts">
import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElDialog,
  ElEmpty,
  ElRow,
  ElSkeleton,
  ElText
} from 'element-plus'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import VueQrcode from 'vue-qrcode'
import log from 'electron-log/renderer'
import type {
  RechargeOrder,
  RechargeProduct,
  RechargeProductsResponse
} from '@shared/godothub/payments'
import { createRechargeOrder, getRechargeOrder, getRechargeProducts } from '@renderer/api/payments'
import { getUserWallet } from '@renderer/api/wallet'

const props = withDefaults(defineProps<{ modelValue?: boolean }>(), { modelValue: false })
const emit = defineEmits<{
  'update:modelValue': [visible: boolean]
  paid: [order: RechargeOrder]
}>()
const { t, locale } = useI18n()

const loading = ref(false)
const creatingOrder = ref(false)
const errorMessage = ref('')
const productsResponse = ref<RechargeProductsResponse | null>(null)
const products = computed(() => productsResponse.value?.products ?? [])
const selectedProductId = ref('')
const rechargeEnabled = ref(false)
const order = ref<RechargeOrder | null>(null)
const orderState = ref<'selecting' | 'pending' | 'paid' | 'expired' | 'closed'>('selecting')
const now = ref(Date.now())
const selectedProduct = computed(
  () => products.value.find((product) => product.id === selectedProductId.value) ?? null
)
const canCreateOrder = computed(() =>
  Boolean(productsResponse.value?.enabled && rechargeEnabled.value && selectedProduct.value)
)
const isLoadingProducts = computed(() => loading.value && !productsResponse.value)
const remainingTime = computed(() => {
  if (!order.value) return ''
  const seconds = Math.max(0, Math.ceil((Date.parse(order.value.expires_at) - now.value) / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
})

let pollTimer: ReturnType<typeof setTimeout> | undefined
let clockTimer: ReturnType<typeof setInterval> | undefined
let pollGeneration = 0
let activeIdempotencyKey: string | null = null

function priceLabel(product: RechargeProduct): string {
  return new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'CNY' }).format(
    product.amount_fen / 100
  )
}

function stopPolling(): void {
  pollGeneration++
  if (pollTimer) clearTimeout(pollTimer)
  pollTimer = undefined
}

function stopClock(): void {
  if (clockTimer) clearInterval(clockTimer)
  clockTimer = undefined
}

function startClock(): void {
  stopClock()
  now.value = Date.now()
  clockTimer = setInterval(() => {
    now.value = Date.now()
    if (order.value && Date.parse(order.value.expires_at) <= now.value) {
      orderState.value = 'expired'
      stopPolling()
      stopClock()
    }
  }, 1000)
}

async function loadProducts(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const [response, wallet] = await Promise.all([getRechargeProducts(), getUserWallet()])
    productsResponse.value = response
    rechargeEnabled.value = wallet.recharge_enabled
    if (!products.value.some((product) => product.id === selectedProductId.value)) {
      selectedProductId.value = products.value[0]?.id ?? ''
    }
  } catch (error) {
    errorMessage.value = 'wallet.recharge.loadFailed'
    log.error('Failed to load credit recharge data', error)
  } finally {
    loading.value = false
  }
}

function handleOrderUpdate(updatedOrder: RechargeOrder): void {
  order.value = updatedOrder
  if (updatedOrder.status === 'paid') {
    orderState.value = 'paid'
    stopPolling()
    stopClock()
    emit('paid', updatedOrder)
    return
  }

  if (updatedOrder.status !== 'pending') {
    orderState.value = 'closed'
    stopPolling()
    stopClock()
    return
  }

  if (Date.parse(updatedOrder.expires_at) <= Date.now()) {
    orderState.value = 'expired'
    stopPolling()
    stopClock()
  }
}

async function pollOrder(generation: number): Promise<void> {
  if (generation !== pollGeneration || !order.value || orderState.value !== 'pending') return
  try {
    const updatedOrder = await getRechargeOrder(order.value.id)
    if (generation !== pollGeneration) return
    handleOrderUpdate(updatedOrder)
  } catch (error) {
    if (generation !== pollGeneration) return
    log.warn('Failed to check credit recharge order status', error)
  }

  if (generation === pollGeneration && orderState.value === 'pending') {
    pollTimer = setTimeout(() => void pollOrder(generation), 2000)
  }
}

function resumePolling(): void {
  if (!order.value || orderState.value !== 'pending') return
  stopPolling()
  startClock()
  void pollOrder(pollGeneration)
}

async function submitOrder(): Promise<void> {
  const product = selectedProduct.value
  const provider = productsResponse.value?.provider
  if (!product || !provider || !canCreateOrder.value || creatingOrder.value) return

  creatingOrder.value = true
  errorMessage.value = ''
  activeIdempotencyKey ??= crypto.randomUUID()
  try {
    const createdOrder = await createRechargeOrder({
      provider,
      productId: product.id,
      idempotencyKey: activeIdempotencyKey
    })
    activeIdempotencyKey = null
    order.value = createdOrder
    if (createdOrder.status === 'pending') {
      orderState.value = 'pending'
      resumePolling()
    } else {
      handleOrderUpdate(createdOrder)
    }
  } catch (error) {
    errorMessage.value = 'wallet.recharge.createFailed'
    log.error('Failed to create credit recharge order', error)
  } finally {
    creatingOrder.value = false
  }
}

function resetOrder(): void {
  stopPolling()
  stopClock()
  order.value = null
  orderState.value = 'selecting'
  activeIdempotencyKey = null
  errorMessage.value = ''
}

function setVisible(visible: boolean): void {
  emit('update:modelValue', visible)
}

watch(selectedProductId, () => {
  activeIdempotencyKey = null
})

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) {
      stopPolling()
      stopClock()
      return
    }

    if (orderState.value === 'pending' && order.value) {
      resumePolling()
    } else if (!productsResponse.value) {
      void loadProducts()
    }
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  stopPolling()
  stopClock()
})
</script>

<template>
  <ElDialog
    :model-value="modelValue"
    :title="t('wallet.recharge.title')"
    width="680px"
    append-to-body
    :close-on-click-modal="false"
    @update:model-value="setVisible"
  >
    <ElSkeleton v-if="isLoadingProducts" :rows="3" animated />
    <ElAlert
      v-else-if="errorMessage && !productsResponse"
      type="error"
      :title="t(errorMessage)"
      show-icon
      :closable="false"
    >
      <ElButton text type="primary" :loading="loading" @click="loadProducts">
        {{ t('wallet.recharge.retry') }}
      </ElButton>
    </ElAlert>
    <template v-else-if="orderState === 'pending' && order">
      <div class="buy-credits-dialog__payment">
        <ElText size="large">{{ t('wallet.recharge.scanToPay') }}</ElText>
        <VueQrcode
          v-if="order.code_url"
          :value="order.code_url"
          :width="216"
          error-correction-level="M"
          type="image/png"
          :color="{ dark: '#000000ff', light: '#ffffffff' }"
        />
        <ElAlert
          v-else
          type="error"
          :title="t('wallet.recharge.codeUnavailable')"
          show-icon
          :closable="false"
        />
        <ElText v-if="remainingTime" type="info">
          {{ t('wallet.recharge.remainingTime', { time: remainingTime }) }}
        </ElText>
        <ElText>{{ t('wallet.recharge.orderChecking') }}</ElText>
      </div>
    </template>
    <ElAlert
      v-else-if="orderState === 'paid'"
      type="success"
      :title="t('wallet.recharge.paid')"
      show-icon
      :closable="false"
    />
    <ElAlert
      v-else-if="orderState === 'expired' || orderState === 'closed'"
      type="warning"
      :title="
        t(orderState === 'expired' ? 'wallet.recharge.expired' : 'wallet.recharge.orderClosed')
      "
      show-icon
      :closable="false"
    />
    <template v-else>
      <ElAlert
        v-if="productsResponse && (!productsResponse.enabled || !rechargeEnabled)"
        type="info"
        :title="t('wallet.recharge.disabled')"
        show-icon
        :closable="false"
      />
      <ElEmpty
        v-else-if="productsResponse && products.length === 0"
        :description="t('wallet.recharge.noProducts')"
      />
      <template v-else>
        <ElText>{{ t('wallet.recharge.chooseProduct') }}</ElText>
        <ElRow
          :gutter="8"
          class="buy-credits-dialog__products"
          role="radiogroup"
          :aria-label="t('wallet.recharge.chooseProduct')"
        >
          <ElCol v-for="product in products" :key="product.id" :span="8">
            <ElCard
              shadow="hover"
              class="buy-credits-dialog__product"
              :class="{ 'is-selected': selectedProductId === product.id }"
              role="radio"
              :aria-checked="selectedProductId === product.id"
              tabindex="0"
              @click="selectedProductId = product.id"
              @keydown.enter.prevent="selectedProductId = product.id"
              @keydown.space.prevent="selectedProductId = product.id"
            >
              <h2 class="buy-credits-price-label">{{ priceLabel(product) }}</h2>
              <ElText type="info">
                {{ product.credit_amount }} {{ t('wallet.recharge.creditUnit') }}
              </ElText>
            </ElCard>
          </ElCol>
        </ElRow>
        <ElAlert
          type="info"
          show-icon
          :closable="false"
          :title="t('wallet.recharge.hint')"
          style="margin-top: 8px"
        />
        <ElAlert
          v-if="errorMessage"
          class="buy-credits-dialog__error"
          type="error"
          :title="t(errorMessage)"
          show-icon
          :closable="false"
          style="margin-top: 8px"
        />
      </template>
    </template>
    <template #footer>
      <ElRow justify="end" :gutter="8">
        <ElCol v-if="orderState === 'expired' || orderState === 'closed'">
          <ElButton @click="resetOrder">{{ t('wallet.recharge.chooseAgain') }}</ElButton>
        </ElCol>
        <ElCol v-if="orderState === 'selecting'">
          <ElButton @click="setVisible(false)">{{ t('actions.cancel') }}</ElButton>
          <ElButton
            type="primary"
            :loading="creatingOrder"
            :disabled="!canCreateOrder"
            @click="submitOrder"
          >
            {{ t('wallet.recharge.createOrder') }}
          </ElButton>
        </ElCol>
        <ElCol v-if="orderState === 'paid'">
          <ElButton type="primary" @click="setVisible(false)">{{ t('actions.close') }}</ElButton>
        </ElCol>
      </ElRow>
    </template>
  </ElDialog>
</template>

<style scoped>
.buy-credits-dialog__products {
  row-gap: 8px;
  margin-top: 16px;
}

.buy-credits-dialog__product {
  min-height: 100px;
  cursor: pointer;
  border: 1px solid var(--el-border-color);
}

.buy-credits-dialog__product :deep(.el-card__body) {
  display: grid;
  min-height: 98px;
  align-content: center;
  justify-items: center;
  gap: 4px;
}

.buy-credits-dialog__product.is-selected {
  border-color: var(--ds-accent-fill-color-default);
  box-shadow: inset 0 0 0 1px var(--ds-accent-fill-color-default);
}

.buy-credits-dialog__product:focus-visible {
  outline: 2px solid var(--ds-accent-fill-color-default);
  outline-offset: 2px;
}

.buy-credits-price-label {
  margin: 0;
}

.buy-credits-dialog__payment {
  display: grid;
  justify-items: center;
  gap: 12px;
  text-align: center;
}
</style>
