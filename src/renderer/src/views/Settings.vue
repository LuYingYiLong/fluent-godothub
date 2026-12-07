<script setup lang="ts">
import SettingsCard from '@renderer/components/SettingsCard.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { Droplet } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { AppSettings } from '../../../shared/settings'
import { ElAlert, ElCol, ElOption, ElRow, ElScrollbar, ElSelect } from 'element-plus'

const { t } = useI18n()
const { settings, isLoading, isSaving, loadFailed, hasError, saveAppSettings } = useAppSettings()
const themeOptions = computed<Array<{ label: string; value: AppSettings['appearance']['theme'] }>>(
  () => [
    { label: t('settings.theme.system'), value: 'system' },
    { label: t('settings.theme.light'), value: 'light' },
    { label: t('settings.theme.dark'), value: 'dark' }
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
</script>

<template>
  <ElScrollbar mask="top">
    <main class="settings-page">
      <ElRow class="settings-list">
        <ElCol v-if="hasError" :span="24">
          <ElAlert
            type="error"
            :closable="false"
            show-icon
            :title="t('settings.messages.errorTitle')"
            :description="
              t(loadFailed ? 'settings.messages.loadFailed' : 'settings.messages.saveFailed')
            "
          />
        </ElCol>
        <ElCol :span="24">
          <SettingsCard
            :header="t('settings.theme.title')"
            :description="t('settings.theme.description')"
            :header-icon="Droplet"
            :header-icon-props="{ size: 24 }"
          >
            <ElSelect
              :model-value="settings.appearance.theme"
              :disabled="isLoading || isSaving"
              :loading="isLoading || isSaving"
              :aria-label="t('settings.theme.title')"
              class="theme-select"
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

.theme-select {
  width: 200px;
  max-width: 100%;
}
</style>
