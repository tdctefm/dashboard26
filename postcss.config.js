// 构建期 px -> rem 换算（与 src/utils/rem.js 配套）
// 约定：样式里直接按 1920 宽的设计稿写 px（如 font-size: 26px），这里自动换算成 rem，
// 运行时由 src/utils/rem.js 按视口宽度改写 html 根字号，实现整体等比缩放。
const rootValue = 100 // 1920 宽时 1rem = 100px，需与 src/utils/rem.js 的 ROOT_FONT_SIZE 一致

export default {
  plugins: {
    'postcss-pxtorem': {
      rootValue,
      propList: ['*'], // 所有含 px 的属性都换算
      minPixelValue: 2, // 1px 细线保留物理像素，避免缩放后发虚
      selectorBlackList: [/^\.no-rem/], // .no-rem-xxx 下的 px 不换算（需要固定尺寸时使用）
      mediaQuery: false, // 媒体查询断点保持物理像素
      exclude: null, // null = 不过滤 node_modules，Element Plus 等第三方样式同样等比缩放
    },
  },
}
