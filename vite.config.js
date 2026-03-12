import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Du Hast Keinen Plan, Jack!',
        short_name: 'Jack Quiz',
        description: 'Das Quiz, bei dem dein Ego leidet.',
        theme_color: '#1a0a2e',
        background_color: '#0d0015',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/'
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png}']
      }
    })
  ]
});
