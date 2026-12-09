<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  ElAlert,
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElScrollbar,
  ElText
} from 'element-plus'
import { initializePhoneLoginCaptcha, loadAliyunCaptchaSdk } from '../../api/aliyunCaptcha'
import { login as requestLogin, requestSmsCode } from '../../api/auth'

const { t } = useI18n()
const phone = ref('')
const code = ref('')
const isRequestingCode = ref(false)
const isLoggingIn = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')
const countdown = ref(0)
let countdownTimer: ReturnType<typeof setInterval> | undefined
let captchaSdkPromise: Promise<void> | null = null

const isBusy = computed(() => isRequestingCode.value || isLoggingIn.value)

function ensureCaptchaSdkLoaded(): Promise<void> {
  if (!captchaSdkPromise) {
    captchaSdkPromise = loadAliyunCaptchaSdk().catch((error: unknown) => {
      captchaSdkPromise = null
      throw error
    })
  }

  return captchaSdkPromise
}

function startCountdown(): void {
  if (countdownTimer) clearInterval(countdownTimer)
  countdown.value = 60
  countdownTimer = setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0 && countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = undefined
    }
  }, 1000)
}

async function requestCode(): Promise<void> {
  if (isBusy.value || countdown.value > 0) return

  const normalizedPhone = phone.value.trim()
  if (!/^\+?\d{6,20}$/.test(normalizedPhone)) {
    errorMessage.value = t('login.validation.phone')
    infoMessage.value = ''
    return
  }

  errorMessage.value = ''
  infoMessage.value = ''
  isRequestingCode.value = true
  try {
    await ensureCaptchaSdkLoaded()
    initializePhoneLoginCaptcha({
      success: async (captchaVerifyParam) => {
        if (!captchaVerifyParam) {
          errorMessage.value = t('login.message.captchaFailed')
          isRequestingCode.value = false
          return
        }

        try {
          const result = await requestSmsCode(normalizedPhone, captchaVerifyParam)
          if (!result.success) {
            errorMessage.value = result.message
            return
          }

          infoMessage.value = t('login.message.codeSent')
          startCountdown()
        } catch {
          errorMessage.value = t('login.message.requestFailed')
        } finally {
          isRequestingCode.value = false
        }
      },
      fail: () => {
        errorMessage.value = t('login.message.captchaFailed')
        isRequestingCode.value = false
      },
      onError: () => {
        errorMessage.value = t('login.message.captchaLoadFailed')
        isRequestingCode.value = false
      },
      onClose: (reason) => {
        if (reason === 'userDismiss') isRequestingCode.value = false
      }
    })
  } catch {
    errorMessage.value = t('login.message.captchaLoadFailed')
    isRequestingCode.value = false
  }
}

async function login(): Promise<void> {
  if (isBusy.value) return
  const normalizedPhone = phone.value.trim()
  const normalizedCode = code.value.trim()
  if (!/^\+?\d{6,20}$/.test(normalizedPhone)) {
    errorMessage.value = t('login.validation.phone')
    infoMessage.value = ''
    return
  }
  if (!/^\d{4,8}$/.test(normalizedCode)) {
    errorMessage.value = t('login.validation.code')
    infoMessage.value = ''
    return
  }

  errorMessage.value = ''
  infoMessage.value = ''
  isLoggingIn.value = true
  try {
    const result = await requestLogin({
      phone: normalizedPhone,
      code: normalizedCode
    })
    if (!result.success) {
      errorMessage.value = result.message
      return
    }

    infoMessage.value = t('login.message.loginSuccess')
  } catch {
    errorMessage.value = t('login.message.loginFailed')
  } finally {
    isLoggingIn.value = false
  }
}

onBeforeUnmount(() => {
  if (countdownTimer) clearInterval(countdownTimer)
})

onMounted(() => {
  void ensureCaptchaSdkLoaded().catch(() => undefined)
})
</script>

<template>
  <ElScrollbar>
    <main class="login-page">
      <div id="godothub-captcha-element" class="captcha-sdk-element"></div>
      <button id="godothub-captcha-trigger" type="button" hidden aria-hidden="true" />
      <ElCard class="login-card" shadow="never">
        <template #header>
          <ElText tag="strong" size="large">{{ t('login.title') }}</ElText>
        </template>
        <ElForm label-position="top" size="large" :disabled="isBusy" @submit.prevent="login">
          <ElFormItem :label="t('login.phone')" for="login-phone">
            <ElInput
              id="login-phone"
              v-model="phone"
              type="tel"
              autocomplete="tel"
              :maxlength="20"
              :placeholder="t('login.phonePlaceholder')"
            />
          </ElFormItem>
          <ElFormItem :label="t('login.code')" for="login-code">
            <ElInput
              id="login-code"
              v-model="code"
              inputmode="numeric"
              autocomplete="one-time-code"
              :maxlength="8"
              :placeholder="t('login.codePlaceholder')"
            >
              <template #append>
                <ElButton
                  :disabled="isBusy || countdown > 0"
                  :loading="isRequestingCode"
                  @click="requestCode"
                >
                  {{ countdown > 0 ? `${countdown}s` : t('login.requestCode') }}
                </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
          <ElFormItem>
            <ElButton
              type="primary"
              native-type="submit"
              class="login-submit"
              :loading="isLoggingIn"
            >
              {{ isLoggingIn ? t('login.loggingIn') : t('login.submit') }}
            </ElButton>
          </ElFormItem>
        </ElForm>
        <ElAlert
          v-if="errorMessage"
          type="error"
          :title="errorMessage"
          :closable="false"
          show-icon
        />
        <ElAlert
          v-else-if="infoMessage"
          type="success"
          :title="infoMessage"
          :closable="false"
          show-icon
        />
      </ElCard>
    </main>
  </ElScrollbar>
</template>

<style scoped>
.login-page {
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 56px 24px 24px;
  -webkit-app-region: drag;
}

.login-card {
  --el-card-padding: 24px;
  width: 100%;
  max-width: 420px;
  -webkit-app-region: no-drag;
}

.login-submit {
  width: 100%;
}

.captcha-sdk-element {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 1000000;
  -webkit-app-region: no-drag;
}
</style>
