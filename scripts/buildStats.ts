// Builds pro-play stats for the draft tool from the hackathon GRID data.
//
//   npm run stats
//
// Reads meta/games.csv and meta/rosters.csv from STL_DATA_DIR (see dataDir.ts) and writes
// data-cache/stats.json. That folder is in .gitignore: the stats come from licensed data,
// so they must never be committed or put in public/. The dev server serves the file at
// /stats.json (see vite.config.ts); the app simply hides the stats when the file is missing.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { DATA_DIR } from './dataDir.ts'

type Row = Record<string, string>

/** Small CSV reader that understands "quoted, values". */
function readCsv(file: string): Row[] {
  const text = readFileSync(resolve(DATA_DIR, 'meta', file), 'utf8')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [header, ...body] = rows.filter((r) => r.length > 1)
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

interface Tally { games: number; wins: number }
const bump = (m: Map<string, Tally>, key: string, won: boolean) => {
  const t = m.get(key) ?? { games: 0, wins: 0 }
  t.games++
  if (won) t.wins++
  m.set(key, t)
}

const games = readCsv('games.csv').filter(
  (g) => g.title === 'lol' && g.finished === 'True' && g.session_valid === 'True' && g.winner_team_id,
)
const gameByKey = new Map(games.map((g) => [`${g.game_id}|${g.session}`, g]))
const latestTeamName = new Map(readCsv('teams.csv').filter((t) => t.title === 'lol').map((t) => [t.team_id, t.name]))

const champs = new Map<string, Tally>()
const teams = new Map<string, Map<string, Tally>>()
const teamGames = new Map<string, Set<string>>()

for (const r of readCsv('rosters.csv')) {
  if (r.title !== 'lol' || !r.character_name) continue
  const g = gameByKey.get(`${r.game_id}|${r.session}`)
  if (!g) continue // unfinished or invalid game
  const won = g.winner_team_id === r.team_id
  bump(champs, r.character_name, won)
  if (!teams.has(r.team_id)) teams.set(r.team_id, new Map())
  bump(teams.get(r.team_id)!, r.character_name, won)
  if (!teamGames.has(r.team_id)) teamGames.set(r.team_id, new Set())
  teamGames.get(r.team_id)!.add(r.game_id)
}

const toList = (m: Map<string, Tally>) =>
  [...m].map(([name, t]) => ({ name, games: t.games, wins: t.wins })).sort((a, b) => b.games - a.games)

const stats = {
  generatedAt: new Date().toISOString(),
  totalGames: games.length,
  patches: [...new Set(games.map((g) => g.patch).filter(Boolean))],
  champions: toList(champs),
  teams: [...teams]
    .map(([id, m]) => ({
      name: latestTeamName.get(id) ?? id,
      games: teamGames.get(id)!.size,
      // Top 20 is plenty for "comfort picks"; keeps the file small.
      champions: toList(m).slice(0, 20),
    }))
    .sort((a, b) => a.name.localeCompare(b.name)),
}

const outDir = resolve(import.meta.dirname, '..', 'data-cache')
mkdirSync(outDir, { recursive: true })
writeFileSync(resolve(outDir, 'stats.json'), JSON.stringify(stats))
console.log(`Wrote data-cache/stats.json: ${stats.totalGames} games, ${stats.champions.length} champions, ${stats.teams.length} teams`)
