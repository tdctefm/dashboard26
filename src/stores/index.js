import { createPinia } from 'pinia'

/**
 * Pinia 实例
 * 需要全局共享的状态时，在 src/stores/modules 下新建文件：
 *   import { defineStore } from 'pinia'
 *   export const useXxxStore = defineStore('xxx', () => { ... })
 */
const pinia = createPinia()

export default pinia
