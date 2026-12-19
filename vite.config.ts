import { defineConfig } from 'vite'
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { offlineBuild } from './scripts/offline-build.ts'

export default defineConfig(({ mode }) => {
  const recovery = mode === 'recovery'
  return {
    plugins: [react(), recovery ? {
      name: 'memstack-recovery',
      apply: 'build',
      writeBundle: {
        order: 'post',
        handler({ dir }) {
          if (!dir) throw new Error('Missing recovery output directory')
          copyFileSync(join(dir, 'migration.html'), join(dir, 'index.html'))
          copyFileSync('scripts/retire-worker.js', join(dir, 'sw.js'))
        },
      },
    } : offlineBuild()],
    server: { host: '127.0.0.1', port: 3000, strictPort: true },
    build: {
      outDir: recovery ? 'dist-recovery' : 'dist',
      copyPublicDir: !recovery,
      rolldownOptions: { input: recovery ? 'migration.html' : ['index.html', 'migration.html'] },
    },
  }
})
