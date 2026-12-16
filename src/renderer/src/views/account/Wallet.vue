<script setup lang="ts">
import { getUserWallet } from '@renderer/api/wallet'
import type { UserWalletResponse } from '@shared/godothub/wallet'
import {
  ElAlert,
  ElButton,
  ElCard,
  ElCol,
  ElRow,
  ElScrollbar,
  ElText,
  ElSkeleton
} from 'element-plus'
import { CircleStarIcon, CoinsIcon, GemIcon, TicketIcon } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import log from 'electron-log'
import { ZodError } from 'zod'
import BuyCreditsDialog from '@renderer/components/BuyCreditsDialog.vue'
import CreatorPointsDialog from '@renderer/components/CreatorPointsDialog.vue'

const { t } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const wallet = ref<UserWalletResponse | null>(null)
const buyCreditsDialogVisible = ref<boolean>(false)
const creatorPointsDialogVisible = ref<boolean>(false)

async function loadWallet(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    wallet.value = await getUserWallet()
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = 'wallet.loadFailed'
      log.error('User wallet response validation failed', error.issues)
    } else {
      errorMessage.value = 'wallet.loadFailed'
      log.error('Failed to load user wallet', error)
    }
  } finally {
    loading.value = false
  }
}

onMounted(loadWallet)
</script>

<template>
  <ElScrollbar mask="top">
    <ElSkeleton v-if="loading" :rows="5" animated />
    <ElAlert v-else-if="errorMessage" type="error" show-icon :closable="false">
      <template #title>{{ t(errorMessage) }}</template>
      <ElButton text type="primary" @click="loadWallet">{{ t('wallet.recharge.retry') }}</ElButton>
    </ElAlert>
    <main v-else-if="wallet" class="wallet__page">
      <div class="wallet__grid">
        <ElRow :gutter="8">
          <ElCol :span="12">
            <ElCard shadow="hover">
              <div class="wallet__content">
                <CoinsIcon :size="36" class="wallet__icon" />
                <div>
                  <ElRow>
                    <ElText>{{ t('wallet.coins') }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText size="large" tag="b" class="wallet__balance">{{
                      wallet.balances.coin
                    }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.coinsDescription') }}</ElText>
                  </ElRow>
                </div>
              </div>
            </ElCard>
          </ElCol>
          <ElCol :span="12">
            <ElCard shadow="hover">
              <div class="wallet__content">
                <GemIcon :size="36" class="wallet__icon" />
                <div>
                  <ElRow>
                    <ElText>{{ t('wallet.diamonds') }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText size="large" tag="b" class="wallet__balance">{{
                      wallet.balances.diamond
                    }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.diamondsDescription') }}</ElText>
                  </ElRow>
                </div>
              </div>
            </ElCard>
          </ElCol>
        </ElRow>
        <ElRow :gutter="8">
          <ElCol :span="12">
            <ElCard shadow="hover">
              <div class="wallet__content">
                <TicketIcon :size="36" class="wallet__icon" />
                <div>
                  <ElRow>
                    <ElText>{{ t('wallet.credits') }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText size="large" tag="b" class="wallet__balance">{{
                      wallet.balances.credit
                    }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.creditsDescription') }}</ElText>
                  </ElRow>
                </div>
                <ElRow align="bottom">
                  <ElButton
                    type="primary"
                    :disabled="!wallet.recharge_enabled"
                    @click="buyCreditsDialogVisible = true"
                  >
                    {{ t('wallet.recharge.title') }}
                  </ElButton>
                </ElRow>
              </div>
            </ElCard>
          </ElCol>
          <ElCol :span="12">
            <ElCard shadow="hover">
              <div class="wallet__content">
                <CircleStarIcon :size="36" class="wallet__icon" />
                <div>
                  <ElRow>
                    <ElText>{{ t('wallet.creatorPoints.title') }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText size="large" tag="b" class="wallet__balance">
                      {{ wallet.balances.creator_point }}
                    </ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.creatorPointsDescription') }}</ElText>
                  </ElRow>
                </div>
                <ElRow align="bottom">
                  <ElButton
                    type="primary"
                    :disabled="!wallet.recharge_enabled"
                    @click="creatorPointsDialogVisible = true"
                  >
                    {{ t('actions.details') }}
                  </ElButton>
                </ElRow>
              </div>
            </ElCard>
          </ElCol>
        </ElRow>
      </div>
    </main>
    <BuyCreditsDialog v-model="buyCreditsDialogVisible" @paid="loadWallet" />
    <CreatorPointsDialog v-model="creatorPointsDialogVisible" />
  </ElScrollbar>
</template>

<style scoped>
.wallet__page {
  padding: 24px;
}

.wallet__grid {
  display: grid;
  gap: 8px;
}

.wallet__icon {
  stroke-width: 1;
  margin-right: 8px;
}

.wallet__balance {
  font-size: 28px;
}

.wallet__content {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 8px;
}
</style>
