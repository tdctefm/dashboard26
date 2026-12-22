import { createRouter, createWebHashHistory } from 'vue-router'

/**
 * 路由表：一个路由 = 一个页面
 * 新增页面步骤：
 * 1. 在 src/views 下新建页面组件，例如 src/views/dashboard/index.vue
 * 2. 在下面 routes 数组中追加一条，component 使用 () => import('@/views/dashboard/index.vue') 懒加载
 */
const routes = [
  {
    path: '/',
    name: 'Home',
    component: () => import('@/views/index.vue'),
    meta: { title: '智能工厂' },
  },
]

const router = createRouter({
  // 大屏一般部署在静态服务器，使用 hash 模式免去服务端 history 重写配置
  history: createWebHashHistory(import.meta.env.VITE_APP_BASE || '/'),
  routes,
})

// 切换路由时同步浏览器标签标题
router.beforeEach((to) => {
  const appTitle = import.meta.env.VITE_APP_TITLE || ''
  document.title = to.meta?.title ? `${to.meta.title} - ${appTitle}` : appTitle
})

export default router
