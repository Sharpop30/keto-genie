import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const base = mode === 'github' ? '/keto-genie/' : '/'

  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.svg'],
        manifest: {
          name: 'keto-genie — השבוע שלי',
          short_name: 'keto-genie',
          description: 'תכנון שבועי אישי לתזונת קיטו',
          theme_color: '#2b174d',
          background_color: '#f8f5fc',
          display: 'standalone',
          start_url: base,
          scope: base,
          lang: 'he',
          dir: 'rtl',
          orientation: 'portrait-primary',
          icons: [
            { src: `${base}pwa-192x192.svg`, sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
            { src: `${base}pwa-512x512.svg`, sizes: '512x512', type: 'image/svg+xml', purpose: 'any maskable' }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,json}'],
          navigateFallback: 'index.html'
        }
      })
    ]
  }
})
