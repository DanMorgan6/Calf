import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/Calf/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Calf Rehab Tracker',
        short_name: 'Calf Rehab',
        start_url: '/Calf/#/',
        display: 'standalone',
        background_color: '#eef2ff',
        theme_color: '#4f46e5',
        icons: [
          { src: '/Calf/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/Calf/icons/icon-512.png', sizes: '512x512', type: 'image/png' }
        ]
      }
    })
  ]
})
