import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/calorie-app/',
  resolve: { alias: { '@': decodeURIComponent(new URL('./src', import.meta.url).pathname) } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      // the app shell only; Supabase requests are never cached
      manifest: {
        name: 'dusk · calorie tracker',
        short_name: 'dusk',
        description: 'calorie and macro tracker',
        start_url: '/calorie-app/',
        scope: '/calorie-app/',
        display: 'standalone',
        background_color: '#0e0e0d',
        theme_color: '#0e0e0d',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
