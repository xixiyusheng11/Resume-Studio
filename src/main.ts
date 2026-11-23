import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import 'element-plus/dist/index.css'
import './styles/main.css'
import './styles/workspace.css'
import './styles/paper.css'
import './styles/print.css'

import App from './App.vue'
import { useResumeStore } from './stores/resume'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(ElementPlus, { locale: zhCn })
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 启动时恢复 localStorage 草稿（若配置了 VITE_RESUME_API 则改走后端）
const store = useResumeStore(pinia)
store.hydrate().finally(() => app.mount('#app'))
