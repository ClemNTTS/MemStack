import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

// Include public/ assets and all generated chunks, even if they have not been opened yet.
export function writeOfflineWorker(output: string) {
  const files = readdirSync(output, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => relative(output, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter(path => !path.startsWith('.') && !path.endsWith('.map') && path !== 'sw.js'
      && path !== 'CNAME' && !path.startsWith('enterprise/'))
    .sort()
  if (!files.includes('index.html')) throw new Error('Missing built index.html')
  let bytes = 0
  const entries = files.map(file => {
    const data = readFileSync(join(output, file))
    bytes += data.length
    const path = file === 'index.html' ? './' : file.split('/').map(encodeURIComponent).join('/')
    return [path, 'sha256-' + createHash('sha256').update(data).digest('base64')]
  })
  const source = readFileSync(new URL('../src/pwa/worker.js', import.meta.url), 'utf8')
  const manifest = JSON.stringify(entries)
  const version = createHash('sha256').update(source).update(manifest).digest('hex')
  writeFileSync(join(output, 'sw.js'), `const version = "${version}"\nconst entries = ${manifest}\n${source}`)
  return { files, bytes }
}

export function offlineBuild(): Plugin {
  return {
    name: 'memstack-offline',
    apply: 'build',
    writeBundle: {
      order: 'post',
      handler(options) {
        if (!options.dir) throw new Error('Missing output directory')
        const { files, bytes } = writeOfflineWorker(options.dir)
        this.info(`Offline: ${files.length} files, ${bytes} bytes before compression`)
      },
    },
  }
}
