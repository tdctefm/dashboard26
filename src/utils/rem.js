/**
 * rem 适配：按 1920 宽设计稿等比缩放，屏幕变小则字号 / 间距同步变小
 *
 * 写法约定：样式里直接按设计稿写 px（如 font-size: 26px），postcss.config.js 中的
 * postcss-pxtorem 会在构建时以 rootValue=100 换算成 rem；这里负责按视口宽度实时
 * 改写 html 的 font-size，1920 宽时 1rem = 100px。
 */

// 设计稿宽度（与 postcss.config.js 的 rootValue 配套）
const DESIGN_WIDTH = 1920
// 设计稿下 1rem 对应的像素
const ROOT_FONT_SIZE = 100
// 缩放上下限：避免超宽屏无限放大、窄窗口缩小到看不清
const MIN_SCALE = 0.4
const MAX_SCALE = 2

function applyRootFontSize() {
  const width = document.documentElement.clientWidth || window.innerWidth || DESIGN_WIDTH
  const scale = Math.min(Math.max(width / DESIGN_WIDTH, MIN_SCALE), MAX_SCALE)
  document.documentElement.style.fontSize = `${(ROOT_FONT_SIZE * scale).toFixed(2)}px`
}

/** 启动适配：立即计算一次，并在窗口尺寸 / 横竖屏变化时重算 */
export function setupRem() {
  applyRootFontSize()
  window.addEventListener('resize', applyRootFontSize)
  window.addEventListener('orientationchange', applyRootFontSize)
}

/**
 * 数据驱动的内联 style 无法经过 postcss 换算，用这个把设计稿 px 转成 rem：
 * :style="{ fontSize: pxToRem(26) }"
 */
export function pxToRem(px) {
  return `${Number(px) / ROOT_FONT_SIZE}rem`
}
