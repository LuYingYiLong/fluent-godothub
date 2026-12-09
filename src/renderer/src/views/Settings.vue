<script setup lang="ts">
import SettingsCard from '@renderer/components/SettingsCard.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import {
  DownloadIcon,
  Droplet,
  FolderInputIcon,
  FolderOpenIcon,
  LanguagesIcon,
  MapPinIcon
} from 'lucide-vue-next'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AppSettings } from '../../../shared/settings'
import { MAX_DOWNLOAD_RATE_KB } from '../../../shared/settings'
import {
  appLanguageSchema,
  contentRegionSchema,
  godotHubLocaleSchema,
  type AppLanguage,
  type ContentRegion,
  type GodotHubLocale
} from '../../../shared/locale'
import {
  ElAlert,
  ElCol,
  ElInput,
  ElInputNumber,
  ElOption,
  ElRow,
  ElScrollbar,
  ElSelect,
  ElButton
} from 'element-plus'
import SettingsGroup from '@renderer/components/SettingsGroup.vue'

const { t } = useI18n()
const { settings, isLoading, isSaving, loadFailed, hasError, saveAppSettings } = useAppSettings()
const choosingDirectory = ref(false)
const downloadSettingsError = ref('')
const languageOptions = computed<Array<{ label: string; value: AppLanguage }>>(() => [
  { label: t('settings.locale.automatic'), value: 'auto' },
  { label: '简体中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' }
])
const regionNames: Record<GodotHubLocale, string> = {
  en: 'English',
  zh: '中文',
  es: 'Español',
  de: 'Deutsch',
  ja: '日本語',
  fr: 'Français',
  pt: 'Português',
  ru: 'Русский'
}
const regionOptions = computed<Array<{ label: string; value: ContentRegion }>>(() => [
  { label: t('settings.locale.automatic'), value: 'auto' },
  ...godotHubLocaleSchema.options.map((value) => ({ label: regionNames[value], value }))
])
const themeOptions = computed<Array<{ label: string; value: AppSettings['appearance']['theme'] }>>(
  () => [
    { label: t('settings.personalization.theme.system'), value: 'system' },
    { label: t('settings.personalization.theme.light'), value: 'light' },
    { label: t('settings.personalization.theme.dark'), value: 'dark' }
  ]
)

async function onThemeChanged(value: unknown): Promise<void> {
  if (value !== 'system' && value !== 'light' && value !== 'dark') return
  if (isLoading.value || isSaving.value) return
  if (value === settings.value.appearance.theme) return

  try {
    await saveAppSettings({ appearance: { theme: value } })
  } catch {
    // 错误状态由组合式函数记录并显示在页面上
  }
}

async function onLanguageChanged(value: unknown): Promise<void> {
  const parsed = appLanguageSchema.safeParse(value)
  if (!parsed.success || isLoading.value || isSaving.value) return
  if (parsed.data === settings.value.language) return
  try {
    await saveAppSettings({ language: parsed.data })
  } catch {
    // 保存失败时由 useAppSettings 回滚语言并显示错误
  }
}

async function onRegionChanged(value: unknown): Promise<void> {
  const parsed = contentRegionSchema.safeParse(value)
  if (!parsed.success || isLoading.value || isSaving.value) return
  if (parsed.data === settings.value.region) return
  try {
    await saveAppSettings({ region: parsed.data })
  } catch {
    // 内容区域和应用语言独立保存
  }
}

async function chooseDownloadDirectory(): Promise<void> {
  if (isLoading.value || isSaving.value || choosingDirectory.value) return
  choosingDirectory.value = true
  downloadSettingsError.value = ''
  try {
    const directory = await window.api.settings.chooseDownloadDirectory()
    if (directory === null || directory === settings.value.downloads.directory) return
    await saveAppSettings({ downloads: { directory } })
  } catch {
    downloadSettingsError.value = t('settings.downloads.downloadLocation.failedToChoose')
  } finally {
    choosingDirectory.value = false
  }
}

async function onRateLimitChanged(value: number | undefined): Promise<void> {
  if (isLoading.value || isSaving.value) return
  const rateLimitKB = value ?? 0
  if (!Number.isSafeInteger(rateLimitKB) || rateLimitKB < 0 || rateLimitKB > MAX_DOWNLOAD_RATE_KB)
    return
  if (rateLimitKB === settings.value.downloads.rateLimitKB) return
  downloadSettingsError.value = ''
  try {
    await saveAppSettings({ downloads: { rateLimitKB } })
  } catch {
    // 保存失败时由 useAppSettings 回滚并显示错误
  }
}
</script>

<template>
  <ElScrollbar mask="top">
    <main class="settings-page">
      <ElRow class="settings-list">
        <ElCol v-if="hasError || downloadSettingsError" :span="24">
          <ElAlert
            type="error"
            :closable="false"
            show-icon
            :title="t('settings.messages.errorTitle')"
            :description="
              downloadSettingsError ||
              t(loadFailed ? 'settings.messages.loadFailed' : 'settings.messages.saveFailed')
            "
          />
        </ElCol>
        <ElCol>
          <SettingsGroup :name="t('settings.locale.title')">
            <SettingsCard
              :header="t('settings.locale.language.title')"
              :description="t('settings.locale.language.description')"
              :header-icon="LanguagesIcon"
            >
              <ElSelect
                :model-value="settings.language"
                :disabled="isLoading || isSaving"
                :loading="isLoading"
                :aria-label="t('settings.locale.language.title')"
                class="locale-select"
                @change="onLanguageChanged"
              >
                <ElOption
                  v-for="option in languageOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </ElSelect>
            </SettingsCard>
            <SettingsCard
              :header="t('settings.locale.region.title')"
              :description="t('settings.locale.region.description')"
              :header-icon="MapPinIcon"
            >
              <ElSelect
                :model-value="settings.region"
                :disabled="isLoading || isSaving"
                :loading="isLoading"
                :aria-label="t('settings.locale.region.title')"
                class="locale-select"
                @change="onRegionChanged"
              >
                <ElOption
                  v-for="option in regionOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </ElSelect>
            </SettingsCard>
          </SettingsGroup>
          <SettingsGroup :name="t('settings.personalization.title')">
            <SettingsCard
              :header="t('settings.personalization.theme.title')"
              :description="t('settings.personalization.theme.description')"
              :header-icon="Droplet"
            >
              <ElSelect
                :model-value="settings.appearance.theme"
                :disabled="isLoading || isSaving"
                :loading="isLoading || isSaving"
                :aria-label="t('settings.personalization.theme.title')"
                @change="onThemeChanged"
              >
                <ElOption
                  v-for="option in themeOptions"
                  :key="option.value"
                  :label="option.label"
                  :value="option.value"
                />
              </ElSelect>
            </SettingsCard>
          </SettingsGroup>
          <SettingsGroup :name="t('settings.downloads.title')">
            <SettingsCard
              :header="t('settings.downloads.downloadLocation.title')"
              :description="t('settings.downloads.downloadLocation.description')"
              :header-icon="FolderInputIcon"
            >
              <ElInput
                :model-value="settings.downloads.directory"
                readonly
                class="download-location-input"
                :aria-label="t('settings.downloads.downloadLocation.title')"
              >
                <template #append>
                  <ElButton
                    :icon="FolderOpenIcon"
                    :loading="choosingDirectory"
                    :disabled="isLoading || isSaving || choosingDirectory"
                    :aria-label="t('settings.downloads.downloadLocation.choose')"
                    @click="chooseDownloadDirectory"
                  />
                </template>
              </ElInput>
            </SettingsCard>
            <SettingsCard
              :header="t('settings.downloads.rateLimit.title')"
              :description="t('settings.downloads.rateLimit.description')"
              :header-icon="DownloadIcon"
            >
              <ElInputNumber
                :model-value="settings.downloads.rateLimitKB"
                :min="0"
                :max="MAX_DOWNLOAD_RATE_KB"
                :precision="0"
                :step="1"
                :value-on-clear="0"
                :disabled="isLoading || isSaving"
                :aria-label="t('settings.downloads.rateLimit.title')"
                @change="onRateLimitChanged"
              >
                <template #suffix>KB/s</template>
              </ElInputNumber>
            </SettingsCard>
          </SettingsGroup>
        </ElCol>
      </ElRow>
    </main>
  </ElScrollbar>
</template>

<style scoped>
.settings-page {
  box-sizing: border-box;
  width: 100%;
  min-height: 100%;
  padding: 24px;
}

.settings-list {
  row-gap: 12px;
}

.download-location-input {
  width: min(420px, 100%);
}

.locale-select {
  width: min(240px, 100%);
}
</style>
