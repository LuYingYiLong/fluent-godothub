import { createApp, h, watch } from 'vue'
import ElementPlus, { ElConfigProvider } from 'element-plus'
import elementZhCN from 'element-plus/es/locale/lang/zh-cn'
import elementEn from 'element-plus/es/locale/lang/en'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@renderer/assets/element-theme.css'
import '@renderer/assets/base.css'
import '@renderer/assets/page-transition.css'
// Import Cropper.js styles and VuePictureCropper styles
import 'cropperjs/dist/cropper.css'
import 'vue-picture-cropper/style.css'
import App from './App.vue'
import router from './router'
import { createI18n } from 'vue-i18n'
import { hydrateSettings, useAppSettings } from './composables/useAppSettings'

import zhCN from './assets/locales/zh-CN.json'
import enUs from './assets/locales/en-US.json'

const { appLanguage } = useAppSettings()

const i18n = createI18n({
  legacy: false,
  locale: appLanguage.value,
  fallbackLocale: 'en-US',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUs
  }
})

watch(
  appLanguage,
  (language) => {
    i18n.global.locale.value = language
    document.documentElement.lang = language
  },
  { immediate: true, flush: 'sync' }
)

async function bootstrap(): Promise<void> {
  await hydrateSettings()
  const platformInfo = await window.api.getPlatformInfo().catch(() => null)
  const messageConfig = { offset: platformInfo?.platform === 'darwin' ? 16 : 46 }
  const app = createApp({
    setup: () => () =>
      h(
        ElConfigProvider,
        {
          locale: appLanguage.value === 'zh-CN' ? elementZhCN : elementEn,
          message: messageConfig
        },
        { default: () => h(App) }
      )
  })
  app.use(router)
  app.use(i18n)
  app.use(ElementPlus)
  app.mount('#app')
}

void bootstrap()
