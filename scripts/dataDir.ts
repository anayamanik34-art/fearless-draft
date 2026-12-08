// Where the hackathon GRID data lives. The data is licensed and must NEVER be
// copied into this project or committed. We only ever read it from its own folder.
//
// Set STL_DATA_DIR in .env.local (not committed) to point at your copy.
// Default: a folder next to this project called stl-hackathon-2026-grid-starter.
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

function readEnvLocal(): Record<string, string> {
  const file = resolve(import.meta.dirname, '..', '.env.local')
  if (!existsSync(file)) return {}
  const out: Record<string, string> = {}
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/)
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return out
}

export const DATA_DIR = resolve(
  import.meta.dirname,
  '..',
  process.env.STL_DATA_DIR ?? readEnvLocal().STL_DATA_DIR ?? '../stl-hackathon-2026-grid-starter',
)

// `npm run check-data` runs this file directly to confirm the path works.
if (import.meta.main) {
  const ok = existsSync(resolve(DATA_DIR, 'meta')) && existsSync(resolve(DATA_DIR, 'lol'))
  console.log(`STL_DATA_DIR -> ${DATA_DIR}`)
  console.log(ok ? 'OK: found meta/ and lol/' : 'NOT FOUND: set STL_DATA_DIR in .env.local')
  process.exit(ok ? 0 : 1)
}
