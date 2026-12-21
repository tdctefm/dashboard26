import { createI18n } from 'vue-i18n'
import en from './en'
import zh from './zh'

/**
 * 全局 i18n 实例。
 * - legacy: false 使用 Composition 模式：组件内 const { t, locale } = useI18n()；
 *   3D 场景等非组件 JS 文件里用 i18n.global.t(...)
 * - 默认英文，暂不做 localStorage 记忆，刷新后回到英文
 */
export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en, zh },
})

// 当前语言（ref），模板/计算属性里读取即自动响应切换
export const locale = i18n.global.locale

export function toggleLocale() {
  locale.value = locale.value === 'en' ? 'zh' : 'en'
}
