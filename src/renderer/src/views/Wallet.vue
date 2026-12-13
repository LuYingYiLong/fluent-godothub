<script setup lang="ts">
import { getUserWallet } from '@renderer/api/wallet'
import { UserWalletResponse } from '@shared/godothub-wallet'
import { ElCard, ElCol, ElRow, ElScrollbar, ElText, ElSkeleton, ElAlert } from 'element-plus'
import { CircleStarIcon, CoinsIcon, GemIcon, TicketIcon } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import log from 'electron-log'
import { ZodError } from 'zod'

const { t } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const wallet = ref<UserWalletResponse | null>(null)

async function loadWallet(): Promise<void> {
  try {
    wallet.value = await getUserWallet()
  } catch (error) {
    if (error instanceof ZodError) {
      log.error('User wallet response validation failed', error.issues)
    } else {
      errorMessage.value = ''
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
    <ElAlert
      v-else-if="errorMessage"
      type="error"
      show-icon
      :closable="false"
      :title="errorMessage"
    />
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
                    <ElText size="large" tag="b">{{ wallet.balances.coin }}</ElText>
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
                    <ElText size="large" tag="b">{{ wallet.balances.diamond }}</ElText>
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
                    <ElText size="large" tag="b">{{ wallet.balances.credit }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.creditsDescription') }}</ElText>
                  </ElRow>
                </div>
              </div>
            </ElCard>
          </ElCol>
          <ElCol :span="12">
            <ElCard shadow="hover">
              <div class="wallet__content">
                <CircleStarIcon :size="36" class="wallet__icon" />
                <div>
                  <ElRow>
                    <ElText>{{ t('wallet.creatorPoints') }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText size="large" tag="b">{{ wallet.balances.credit }}</ElText>
                  </ElRow>
                  <ElRow>
                    <ElText type="info">{{ t('wallet.creatorPointsDescription') }}</ElText>
                  </ElRow>
                </div>
              </div>
            </ElCard>
          </ElCol>
        </ElRow>
      </div>
    </main>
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
}

.wallet__content {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px;
}
</style>
