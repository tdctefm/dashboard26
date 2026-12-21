import { createApp } from 'vue'

// Element Plus 暗色变量（不需要暗色主题可删除这一行）
import 'element-plus/theme-chalk/dark/css-vars.css'
import 'remixicon/fonts/remixicon.css'
// 全局样式入口
import '@/assets/styles/index.scss'

import App from './App.vue'
import router from '@/router'
import pinia from '@/stores'
import { i18n } from '@/locales'
// rem 适配：html 根字号随视口宽度等比缩放
import { setupRem } from '@/utils/rem'

// 数字滚动组件（vue3-animate-number）
import AnimateNumberModule from 'vue3-animate-number'

/**
 * 该包只提供 UMD 产物，导入后组件藏在 default.default.vueAnimateNumber 里，
 * 这里统一解包并在全局注册一次，页面里直接写 <animate-number :value="..." /> 即可
 */
function resolveAnimateNumber(mod) {
  let current = mod
  while (current && typeof current === 'object' && !current.render && !current.setup) {
    if (current.vueAnimateNumber) return current.vueAnimateNumber
    if (!current.default) break
    current = current.default
  }
  return current
}

// 首屏渲染前先把根字号算好，避免尺寸闪一下
setupRem()

const app = createApp(App)
const AnimateNumber = resolveAnimateNumber(AnimateNumberModule)
app.component('AnimateNumber', AnimateNumber) // <animate-number> / <AnimateNumber>
app.component('VueAnimateNumber', AnimateNumber) // <vue-animate-number>

app.use(pinia).use(router).use(i18n).mount('#app')
