<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Border, Button, StackPanel, TextBlock, TextBox } from 'winuionweb'

const { t } = useI18n()
const phone = ref('')
const code = ref('')
const isRequestingCode = ref(false)
const isLoggingIn = ref(false)
const errorMessage = ref('')
const infoMessage = ref('')
const countdown = ref(0)
let countdownTimer: ReturnType<typeof setInterval> | undefined

const isBusy = computed(() => isRequestingCode.value || isLoggingIn.value)

function startCountdown(): void {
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
    const result = await window.api.auth.requestSmsCode(normalizedPhone)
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
}

async function login(): Promise<void> {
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
    const result = await window.api.auth.login({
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
</script>

<template>
  <main class="login-page">
    <Border
      Width="100%"
      MaxWidth="420"
      Height="Auto"
      HorizontalAlignment="Center"
      VerticalAlignment="Center"
      Padding="32"
      CornerRadius="8"
      BorderThickness="1"
      Background="{ThemeResource CardBackgroundFillColorDefaultBrush}"
      BorderBrush="{ThemeResource CardStrokeColorDefaultBrush}"
      class="login-card"
    >
      <StackPanel Spacing="16" class="login-form">
        <TextBlock Style="{StaticResource TitleTextBlockStyle}" :Text="$t('login.title')" />

        <TextBox
          v-model:text="phone"
          :Header="t('login.phone')"
          :PlaceholderText="t('login.phonePlaceholder')"
          InputScope="TelephoneNumber"
          MaxLength="20"
          :IsEnabled="!isBusy"
        />
        <StackPanel Orientation="Horizontal" Spacing="8" class="code-row">
          <TextBox
            v-model:text="code"
            :Header="t('login.code')"
            :PlaceholderText="t('login.codePlaceholder')"
            InputScope="Number"
            MaxLength="8"
            :IsEnabled="!isBusy"
            Width="70%"
          />
          <Button
            class="code-button"
            VerticalAlignment="Bottom"
            :Content="countdown > 0 ? `${countdown}s` : t('login.requestCode')"
            :IsEnabled="!isBusy && countdown === 0"
            Width="calc(30% - 8px)"
            @click="requestCode"
          />
        </StackPanel>
        <Button
          HorizontalAlignment="Stretch"
          Style="{StaticResource AccentButtonStyle}"
          :Content="isLoggingIn ? t('login.loggingIn') : t('login.submit')"
          :IsEnabled="!isBusy"
          @click="login"
        />

        <p v-if="errorMessage" class="login-message login-error" role="alert">
          {{ errorMessage }}
        </p>
        <p v-else-if="infoMessage" class="login-message login-info" role="status">
          {{ infoMessage }}
        </p>
      </StackPanel>
    </Border>
  </main>
</template>

<style scoped>
.login-page {
  display: grid;
  width: 100%;
  height: 100%;
  min-height: 0;
  place-items: center;
  padding: 28px;
  -webkit-app-region: drag;
}

.login-form {
  width: 100%;
  -webkit-app-region: none;
}

.code-row {
  width: 100%;
}

.login-message,
.captcha-note {
  margin: 16px 0 0;
  font-size: 13px;
  line-height: 1.5;
}

.login-error {
  color: #c42b1c;
}

.login-info {
  color: #107c10;
}
</style>
