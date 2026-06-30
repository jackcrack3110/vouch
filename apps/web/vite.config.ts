import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Brand palette (locked): indigo / teal / coral / white.
export default defineConfig({
  // The .env lives at the monorepo root, not in apps/web — point Vite there
  // so VITE_* vars are picked up.
  envDir: fileURLToPath(new URL('../../', import.meta.url)),
  // Resolve the shared workspace package from its TS source so Vite compiles
  // it directly (avoids CJS named-export detection issues from the dist build).
  // The API still consumes the compiled dist; only the bundler needs source.
  resolve: {
    alias: {
      '@vouch/shared': fileURLToPath(
        new URL('../../packages/shared/src/index.ts', import.meta.url),
      ),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Vouch',
        short_name: 'Vouch',
        description: 'Meet people worth vouching for.',
        theme_color: '#3A2E8C',
        background_color: '#FFFFFF',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        // app shell + stale-while-revalidate is configured per-route in later sprints
      },
    }),
  ],
  server: { port: 5173 },
});
