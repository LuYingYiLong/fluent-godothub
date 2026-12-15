<script setup lang="ts">
import { ContentRegion, GodotHubLocale, godotHubLocaleSchema } from '@shared/app/locale'
import {
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElRate,
  ElScrollbar,
  ElSelect
} from 'element-plus'
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import TipTap from './TipTap.vue'
import { useAppSettings } from '@renderer/composables/useAppSettings.js'

const props = withDefaults(defineProps<{ modelValue?: boolean }>(), { modelValue: false })
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
const { t } = useI18n()
const contentHtml = ref<string>('')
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
const languageOptions = computed<Array<{ label: string; value: ContentRegion }>>(() => [
  ...godotHubLocaleSchema.options.map((value) => ({ label: regionNames[value], value }))
])
const selectedContentLanguage = ref<string>('')
const score = ref<number>(0)
const title = ref<string>('')

onMounted(() => {
  const { godothubLocale } = useAppSettings()
  selectedContentLanguage.value = godothubLocale.value
})
</script>

<template>
  <ElDialog
    :model-value="props.modelValue"
    :title="t('newPost.title')"
    class="new-post-dialog"
    body-class="new-post-dialog__body"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElScrollbar mask="top">
      <ElForm label-position="top">
        <ElFormItem :label="t('newPost.contentLanguage')">
          <ElSelect v-model="selectedContentLanguage">
            <ElOption
              v-for="option in languageOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem :label="t('newPost.score')">
          <ElRate v-model="score" :max="5" />
        </ElFormItem>
        <ElFormItem :label="t('newPost.title2')">
          <ElInput v-model="title" />
        </ElFormItem>
        <ElFormItem :label="t('newPost.content')">
          <TipTap v-model="contentHtml" class="new-post-dialog__editor" />
        </ElFormItem>
      </ElForm>
    </ElScrollbar>
    <template #footer>
      <ElButton type="primary">{{ t('actions.submit') }}</ElButton>
    </template>
  </ElDialog>
</template>

<style scoped>
.new-post-dialog__editor {
  width: 100%;
}

:global(.el-dialog.new-post-dialog) {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  height: min(720px, calc(80vh - 48px));
  min-height: min(600px, calc(80vh - 48px));
  max-height: calc(80vh - 48px);
}

:global(.el-dialog.new-post-dialog .new-post-dialog__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}
</style>
