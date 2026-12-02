import './assets/main.css'

import { createApp } from 'vue'
import WinUIOnWeb from 'winuionweb'
import 'winuionweb/style.css'
import App from './App.vue'
import axios from 'axios'

axios.defaults.baseURL = 'https://godothub.com'
createApp(App).use(WinUIOnWeb, { locale: 'zh-CN' }).mount('#app')
