import path from 'path'

import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@components': path.resolve(__dirname, 'src/components/index.ts'),
      '@constants': path.resolve(__dirname, 'src/constants/index.ts'),
      '@pages': path.resolve(__dirname, 'src/pages/index.ts'),
      '@queries': path.resolve(__dirname, 'src/queries/index.ts'),
      '@routes': path.resolve(__dirname, 'src/routes/index.ts'),
      '@services': path.resolve(__dirname, 'src/services/index.ts'),
      '@stores': path.resolve(__dirname, 'src/stores/index.ts'),
      '@styles': path.resolve(__dirname, 'src/styles/index.ts'),
      '@types': path.resolve(__dirname, 'src/types/index.ts'),
      '@utils': path.resolve(__dirname, 'src/utils/index.ts'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    restoreMocks: true,
    env: {
      VITE_PETSSVC_APPID: '99',
    },
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/test/**', 'src/**/*.test.{ts,tsx}', 'src/**/index.ts', 'src/main.tsx'],
    },
  },
  server: {
    port: 7101,
    strictPort: true,
    open: false,
    cors: true,
    proxy: {
      '/api/auth': {
        target: 'http://localhost:7201',
        changeOrigin: true,
        secure: false,
      },
      '/api': {
        target: 'http://localhost:7201',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
