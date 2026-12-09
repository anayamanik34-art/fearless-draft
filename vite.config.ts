import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/**
 * Serves data-cache/stats.json (made by `npm run stats`) at /stats.json, on your own
 * computer only. It is never copied into the build, because it comes from licensed data.
 */
function localStats(): Plugin {
  const file = resolve(import.meta.dirname, 'data-cache', 'stats.json')
  return {
    name: 'local-stats',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/stats.json', (_req, res) => {
        if (!existsSync(file)) {
          res.statusCode = 404
          res.end('Run `npm run stats` first')
          return
        }
        res.setHeader('Content-Type', 'application/json')
        res.end(readFileSync(file))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), localStats()],
})
