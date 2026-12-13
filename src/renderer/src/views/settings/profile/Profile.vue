<script setup lang="ts">
import {
  ElAlert,
  ElForm,
  ElFormItem,
  ElInput,
  ElRow,
  ElSkeleton,
  ElText,
  ElButton,
  ElAvatar
} from 'element-plus'
import { useI18n } from 'vue-i18n'
import { BilibiliIcon, DiscordIcon, SteamIcon } from 'vue3-simple-icons'
import log from 'electron-log'
import { refreshUserRecord } from '@renderer/api/auth'
import { computed, onMounted, ref } from 'vue'
import type { GodotHubUserRecord } from '@shared/godothub-auth'
import { formatLocalizedDate, getGodothubAuthorImageUrl } from '@renderer/utils/utils'
import { getAccountStoreIdentifier } from '@renderer/api/account'
import { PencilIcon } from 'lucide-vue-next'

const { t, locale } = useI18n()
const loading = ref<boolean>(true)
const errorMessage = ref<string>('')
const userRecord = ref<GodotHubUserRecord | null>(null)
const userIdentifier = ref<string>('')
const identifierNextChangeAtTime = ref<string>('')
const name = ref<string>('')
const bio = ref<string>('')
const bilibiliUrl = ref<string>('')
const steamUrl = ref<string>('')
const discordUrl = ref<string>('')
const avatarUrl = computed(() =>
  userRecord.value?.avatar
    ? getGodothubAuthorImageUrl(userRecord.value.id, userRecord.value.avatar)
    : ''
)

async function loadProfile(): Promise<void> {
  loading.value = true
  errorMessage.value = ''
  try {
    const [record, storeIdentifier] = await Promise.all([
      refreshUserRecord(),
      getAccountStoreIdentifier()
    ])

    name.value = record.name
    bio.value = record.bio
    bilibiliUrl.value = record.bilibili_url
    steamUrl.value = record.steam_url
    discordUrl.value = record.discord_url
    userIdentifier.value = storeIdentifier.identifier

    const nextChangeAt = storeIdentifier.nextChangeAt
    if (nextChangeAt == null) {
      identifierNextChangeAtTime.value = ''
    } else {
      const timestamp =
        typeof nextChangeAt === 'number'
          ? new Date(nextChangeAt < 1e12 ? nextChangeAt * 1000 : nextChangeAt).toISOString()
          : nextChangeAt
      identifierNextChangeAtTime.value = formatLocalizedDate(timestamp, locale.value)
    }

    userRecord.value = record
  } catch (error) {
    errorMessage.value = 'settings.account.profile.messages.loadFailed'
    log.error('Failed to load profile for editing', error)
  } finally {
    loading.value = false
  }
}

onMounted(() => void loadProfile())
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
  <main v-else-if="userRecord">
    <ElForm label-position="top">
      <ElFormItem :label="t('settings.account.profile.avatar')">
        <div class="profile__avatar-warp">
          <ElAvatar class="profile__avatar" :src="avatarUrl" :size="128">
            {{ name.slice(0, 1) }}
          </ElAvatar>
          <ElButton circle class="profile__avatar-edit">
            <template #icon>
              <PencilIcon :size="18" />
            </template>
          </ElButton>
        </div>
      </ElFormItem>
      <ElFormItem :label="t('settings.account.profile.name')">
        <ElInput v-model="name" :maxlength="40" :spellcheck="false" show-word-limit />
      </ElFormItem>
      <ElFormItem :label="t('settings.account.profile.identifier')">
        <ElInput v-model="userIdentifier" :spellcheck="false" />
        <ElText v-if="identifierNextChangeAtTime" type="info">{{
          t('settings.account.profile.identifierHint', { date: identifierNextChangeAtTime })
        }}</ElText>
      </ElFormItem>
      <ElFormItem :label="t('settings.account.profile.bio')">
        <ElInput
          v-model="bio"
          type="textarea"
          :rows="5"
          :maxlength="64"
          :spellcheck="false"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem class="profile__social-links" :label="t('settings.account.profile.socialLinks')">
        <ElInput v-model="bilibiliUrl" :spellcheck="false" :prefix-icon="BilibiliIcon" />
        <ElInput v-model="steamUrl" :spellcheck="false" :prefix-icon="SteamIcon" />
        <ElInput v-model="discordUrl" :spellcheck="false" :prefix-icon="DiscordIcon" />
      </ElFormItem>
    </ElForm>
    <ElRow justify="end">
      <ElButton type="primary">{{ t('actions.save') }}</ElButton>
    </ElRow>
  </main>
</template>

<style scoped>
.profile__avatar-warp {
  position: relative;
  min-width: 0;
}

.profile__avatar {
  display: flex;
}

.profile__avatar-edit {
  position: absolute;
  right: 0;
  bottom: 8%;
  width: 32px;
  height: 32px;
  padding: 0;
}

.profile__social-links :deep(.el-form-item__content) {
  row-gap: 8px;
}
</style>
