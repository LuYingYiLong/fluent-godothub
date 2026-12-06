import './assets/main.css'

import { createApp } from 'vue'
import LegacyWinUI from './plugins/legacy-winui'
// import 'winuionweb/style.css'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@renderer/assets/element-theme.css'
import App from './App.vue'
import axios from 'axios'
import router from './router'
import { createI18n } from 'vue-i18n'
import { hydrateSettings } from './composables/useAppSettings'

import zhCN from './assets/locales/zh-CN.json'
import enUs from './assets/locales/en-US.json'

axios.defaults.baseURL = 'https://godothub.com'

const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: 'en-US',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUs
  }
})

async function bootstrap(): Promise<void> {
  await hydrateSettings()
  const app = createApp(App)
  app.use(router)
  app.use(LegacyWinUI, { locale: 'zh-CN' })
  app.use(i18n)
  app.use(ElementPlus)
  app.mount('#app')
}

void bootstrap()
