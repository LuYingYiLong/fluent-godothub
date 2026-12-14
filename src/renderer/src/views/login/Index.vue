<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElButton, ElCard, ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus'
import { initializePhoneLoginCaptcha, loadAliyunCaptchaSdk } from '../../api/aliyunCaptcha'
import { login as requestLogin, requestSmsCode } from '../../api/auth'
import GradientASCII from '@renderer/components/GradientASCII.vue'

const { t } = useI18n()
const stageColors = ['#003e92', '#0067c0', '#4cc2ff', '#99ebff']
const phone = ref('')
const code = ref('')
const isRequestingCode = ref(false)
const isLoggingIn = ref(false)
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
    ElMessage.error(t('login.validation.phone'))
    return
  }

  isRequestingCode.value = true
  try {
    await ensureCaptchaSdkLoaded()
    initializePhoneLoginCaptcha({
      success: async (captchaVerifyParam) => {
        if (!captchaVerifyParam) {
          ElMessage.error(t('login.message.captchaFailed'))
          isRequestingCode.value = false
          return
        }

        try {
          const result = await requestSmsCode(normalizedPhone, captchaVerifyParam)
          if (!result.success) {
            ElMessage.error(result.message)
            return
          }

          ElMessage.success(t('login.message.codeSent'))
          startCountdown()
        } catch {
          ElMessage.error(t('login.message.requestFailed'))
        } finally {
          isRequestingCode.value = false
        }
      },
      fail: () => {
        ElMessage.error(t('login.message.captchaFailed'))
        isRequestingCode.value = false
      },
      onError: () => {
        ElMessage.error(t('login.message.captchaLoadFailed'))
        isRequestingCode.value = false
      },
      onClose: (reason) => {
        if (reason === 'userDismiss') isRequestingCode.value = false
      }
    })
  } catch {
    ElMessage.error(t('login.message.captchaLoadFailed'))
    isRequestingCode.value = false
  }
}

async function login(): Promise<void> {
  if (isBusy.value) return
  const normalizedPhone = phone.value.trim()
  const normalizedCode = code.value.trim()
  if (!/^\+?\d{6,20}$/.test(normalizedPhone)) {
    ElMessage.error(t('login.validation.phone'))
    return
  }
  if (!/^\d{4,8}$/.test(normalizedCode)) {
    ElMessage.error(t('login.validation.code'))
    return
  }

  isLoggingIn.value = true
  try {
    const result = await requestLogin({
      phone: normalizedPhone,
      code: normalizedCode
    })
    if (!result.success) {
      ElMessage.error(result.message)
      return
    }

    ElMessage.success(t('login.message.loginSuccess'))
  } catch {
    ElMessage.error(t('login.message.loginFailed'))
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
  <GradientASCII class="background" :colors="stageColors" />
  <main class="login-page">
    <div id="godothub-captcha-element" class="captcha-sdk-element"></div>
    <button id="godothub-captcha-trigger" type="button" hidden aria-hidden="true" />
    <ElCard class="login-card" shadow="never">
      <h1>{{ t('login.title') }}</h1>
      <ElForm label-position="top" :disabled="isBusy" @submit.prevent="login">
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
          <ElButton type="primary" native-type="submit" class="login-submit" :loading="isLoggingIn">
            {{ isLoggingIn ? t('login.loggingIn') : t('login.submit') }}
          </ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>
  </main>
</template>

<style scoped>
.background {
  position: relative;
  -webkit-app-region: drag;
}

.login-page {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  place-items: center;
  -webkit-app-region: drag;
}

.login-card {
  --el-card-padding: 24px;
  width: 100%;
  min-width: 360px;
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
