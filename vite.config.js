import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/Calf/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Calf Rehab Tracker',
        short_name: 'Calf Rehab',
        description: 'REBUILD calf injury rehabilitation tracker',
        theme_color: '#4f46e5',
        background_color: '#eef2ff',
        display: 'standalone',
        start_url: '/Calf/',
        icons: [
          {
            src: '/Calf/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/Calf/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ]
})
