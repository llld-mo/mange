import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { use_auth_store } from './stores/auth_store'

import './styles/index.scss'

const use_mock = String(import.meta.env.VITE_USE_MOCK ?? '').toLowerCase() === 'true'
if (use_mock) {
  import('./mock')
}

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus)

const auth_store = use_auth_store()
auth_store.init_auth()

app.mount('#app')
