import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { offlineBuild } from './scripts/offline-build.ts'

export default defineConfig({
  plugins: [react(), offlineBuild()],
  server: { host: '127.0.0.1', port: 3000, strictPort: true },
})
