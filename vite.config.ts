import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

const APP_NAME = 'のうトレ'
const THEME_COLOR = '#1f5fa8'
const BACKGROUND_COLOR = '#fffdf7'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages（https://<ユーザー名>.github.io/nou-tore/）で公開するため
  base: '/nou-tore/',
  plugins: [
    vue(),
    vueDevTools(),
    VitePWA({
      // 更新はユーザーが「更新する」を押したときだけ反映する（ゲームの途中で再読み込みしないため）
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: APP_NAME,
        short_name: APP_NAME,
        description: '脳トレ・リハビリの補助として使う脳トレサイト',
        lang: 'ja',
        display: 'standalone',
        // タブレット・スマホの縦向きでも使う（docs/requirements/responsive-layout.md）
        orientation: 'any',
        theme_color: THEME_COLOR,
        background_color: BACKGROUND_COLOR,
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,webp,txt}'],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
