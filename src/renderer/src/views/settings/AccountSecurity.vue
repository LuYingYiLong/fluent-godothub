<script setup lang="ts">
import { ElAlert, ElLink, ElSkeleton } from 'element-plus'
import SettingsGroup from '@renderer/components/SettingsGroup.vue'
import { useI18n } from 'vue-i18n'
import SettingsCard from '@renderer/components/SettingsCard.vue'
import { onMounted, ref } from 'vue'
import { getUserAccountSecurity } from '@renderer/api/account-security'
import { AccountSecurityResponse } from '../../../../shared/godothub-account-security'
import { ZodError } from 'zod'
import log from 'electron-log'
import { ExternalLinkIcon, IdCardIcon, MailIcon, SmartphoneIcon } from 'lucide-vue-next'
import { QqIcon, WeChatIcon } from 'vue3-simple-icons'

const { t } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const security = ref<AccountSecurityResponse | null>(null)

async function load(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    security.value = await getUserAccountSecurity()
  } catch (error) {
    if (error instanceof ZodError) {
      errorMessage.value = 'settings.account.accountSecurity.message.validationFailed'
      log.error('Account security data validation failed', error)
    } else {
      errorMessage.value = 'settings.account.accountSecurity.message.failedToLoad'
      log.error('Failed to load account security data', error)
    }
  } finally {
    loading.value = false
  }
}

onMounted(() => load())
</script>

<template>
  <ElSkeleton v-if="loading" :rows="5" animated />
  <ElAlert
    v-else-if="errorMessage"
    type="error"
    :closable="false"
    show-icon
    :title="t(errorMessage)"
  />
  <main v-else-if="security">
    <SettingsGroup :name="t('settings.account.accountSecurity.verification.title')">
      <SettingsCard
        :header="t('settings.account.accountSecurity.verification.email')"
        :description="
          security.email_bound
            ? security.email_masked
            : t('settings.account.accountSecurity.message.notLinked')
        "
        :header-icon="MailIcon"
        href="https://godothub.com/settings/account"
      />
      <SettingsCard
        :header="t('settings.account.accountSecurity.verification.phoneNumber')"
        :description="
          security.phone_bound
            ? security.phone_masked
            : t('settings.account.accountSecurity.message.notLinked')
        "
        :header-icon="SmartphoneIcon"
        href="https://godothub.com/settings/account"
      />
      <SettingsCard
        :header="t('settings.account.accountSecurity.verification.identityVerification')"
        :description="
          security.real_name_verified
            ? security.real_name_masked
            : t('settings.account.accountSecurity.message.notValidated')
        "
        :header-icon="IdCardIcon"
        href="https://godothub.com/settings/account"
      />
    </SettingsGroup>
    <SettingsGroup :name="t('settings.account.accountSecurity.linkedAccounts.title')">
      <SettingsCard
        :header="t('settings.account.accountSecurity.linkedAccounts.qq')"
        :description="
          security.oauth_providers.qq.bound
            ? security.oauth_providers.qq.nickname
            : t('settings.account.accountSecurity.message.notLinked')
        "
        :header-icon="QqIcon"
        href="https://godothub.com/settings/account"
      />
      <SettingsCard
        :header="t('settings.account.accountSecurity.linkedAccounts.weChat')"
        :description="
          security.oauth_providers.wechat.bound
            ? security.oauth_providers.wechat.nickname
            : t('settings.account.accountSecurity.message.notLinked')
        "
        :header-icon="WeChatIcon"
        href="https://godothub.com/settings/account"
      />
    </SettingsGroup>
    <ElLink
      type="danger"
      :icon="ExternalLinkIcon"
      href="https://godothub.com/settings/account"
      target="_blank"
    >
      {{ t('settings.account.accountSecurity.actions.deleteAccount') }}
    </ElLink>
  </main>
</template>
