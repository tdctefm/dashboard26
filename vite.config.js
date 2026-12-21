import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())
  const baseApi = env.VITE_APP_BASE_API || '/api'

  return {
    base: mode === 'production' ? '/dashboard26/' : (env.VITE_APP_BASE || '/'),
    plugins: [
      vue(),
      // Vue / Vue Router / Pinia / vue-i18n API 与 Element Plus 方法的自动引入
      AutoImport({
        imports: ['vue', 'vue-router', 'pinia', 'vue-i18n'],
        resolvers: [ElementPlusResolver()],
        dts: false,
      }),
      // components 目录下的组件与 Element Plus 组件自动按需引入
      Components({
        dirs: ['src/components'],
        extensions: ['vue'],
        deep: true,
        resolvers: [ElementPlusResolver()],
        dts: false,
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: Number(env.VITE_APP_PORT) || 5173,
      open: false,
      proxy: {
        // 开发环境接口代理，target 在 .env.development 中配置
        [baseApi]: {
          target: env.VITE_APP_PROXY_TARGET || 'http://127.0.0.1:8080',
          changeOrigin: true,
          rewrite: (path) => path.replace(new RegExp(`^${baseApi}`), ''),
        },
      },
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      sourcemap: false,
      chunkSizeWarningLimit: 2000,
    },
  }
})
