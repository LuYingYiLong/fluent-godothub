<script setup lang="ts">
import AppIcon from '@renderer/components/AppIcon.vue'
import SettingsCard from '@renderer/components/SettingsCard.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings'
import { Droplet } from 'lucide-vue-next'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ComboBox, InfoBar, ScrollViewer, StackPanel } from 'winuionweb'
import type { AppSettings } from '../../../shared/settings'

const { t } = useI18n()
const { settings, isLoading, isSaving, loadFailed, hasError, saveAppSettings } = useAppSettings()
const themeOptions = computed(() => [
  { label: t('settings.theme.system'), value: 'system' },
  { label: t('settings.theme.light'), value: 'light' },
  { label: t('settings.theme.dark'), value: 'dark' }
])

interface ComboBoxSelectionChangedEvent {
  AddedItems?: unknown[]
}

async function onThemeChanged(
  _sender: unknown,
  args: ComboBoxSelectionChangedEvent
): Promise<void> {
  const selected = args.AddedItems?.[0]
  if (!selected || typeof selected !== 'object' || !('value' in selected)) return

  const value = (selected as { value: unknown }).value
  if (value !== 'system' && value !== 'light' && value !== 'dark') return
  if (value === settings.value.appearance.theme) return

  try {
    await saveAppSettings({ appearance: { theme: value as AppSettings['appearance']['theme'] } })
  } catch {
    // 错误状态由组合式函数记录并显示在页面上
  }
}
</script>

<template>
  <ScrollViewer
    Width="100%"
    Height="100%"
    HorizontalScrollMode="Disabled"
    HorizontalScrollBarVisibility="Disabled"
    VerticalScrollMode="Auto"
    VerticalScrollBarVisibility="Auto"
  >
    <StackPanel Spacing="12" Padding="24">
      <InfoBar
        v-if="hasError"
        IsOpen="True"
        IsClosable="False"
        Severity="Error"
        :Title="$t('settings.messages.errorTitle')"
        :Message="$t(loadFailed ? 'settings.messages.loadFailed' : 'settings.messages.saveFailed')"
      />
      <SettingsCard
        :header="$t('settings.theme.title')"
        :description="$t('settings.theme.description')"
        :header-icon="AppIcon"
        :header-icon-props="{ windows: '\uE771', fallback: Droplet }"
      >
        <ComboBox
          :ItemsSource="themeOptions"
          :SelectedValue="settings.appearance.theme"
          DisplayMemberPath="label"
          SelectedValuePath="value"
          :IsEnabled="!isLoading && !isSaving"
          Width="200"
          @selection-changed="onThemeChanged"
        />
      </SettingsCard>
    </StackPanel>
  </ScrollViewer>
</template>
