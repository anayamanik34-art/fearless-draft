// Suggests champions for the current pick or ban, using pro-play stats.
// Kept simple on purpose so every suggestion can explain itself in plain words.
import { CHAMPIONS } from '../data/champions.ts'
import type { ActionKind, Unavailable } from './rules.ts'
import { pct, type ChampStat, type Stats, type TeamStat } from './useStats.ts'

export interface Suggestion {
  champion: string
  score: number
  reasons: string[]
}

interface Input {
  kind: ActionKind
  stats: Stats | null
  unavailable: Map<string, Unavailable>
  /** The team making this pick or ban (if it matches a real team). */
  team?: TeamStat
  /** The other team (if it matches a real team). */
  opponent?: TeamStat
  limit?: number
}

/** Win rate pulled toward 50% when there are few games, so 2 wins out of 2 doesn't look perfect. */
const steadyWinRate = (c: ChampStat) => (c.wins + 5) / (c.games + 10)
const championOrder = new Map(CHAMPIONS.map((name, index) => [name, index]))

export function suggest({ kind, stats, unavailable, team, opponent, limit = 5 }: Input): Suggestion[] {
  if (!stats || stats.totalGames <= 0 || stats.champions.length === 0) return []
  const pro = new Map(stats.champions.map((c) => [c.name, c]))
  const mine = new Map(team?.champions.map((c) => [c.name, c]))
  const theirs = new Map(opponent?.champions.map((c) => [c.name, c]))

  const out: Suggestion[] = []
  for (const name of CHAMPIONS) {
    if (unavailable.has(name)) continue
    const p = pro.get(name)
    if (!p) continue // never picked in pro play: don't suggest it

    const reasons: string[] = []
    // How popular the champion is in pro play (0 to about 0.3).
    let score = p.games / stats.totalGames
    // A small bonus or penalty for winning more or less than half the time.
    score += (steadyWinRate(p) - 0.5) * 0.5
    reasons.push(`Picked in ${pct(p.games, stats.totalGames)} of recorded games, won ${pct(p.wins, p.games)}`)

    if (kind === 'pick') {
      const m = mine.get(name)
      if (m && team) {
        score += (m.games / team.games) * 1.5
        reasons.unshift(`${team.name} played it ${m.games}× (won ${pct(m.wins, m.games)})`)
      }
      const t = theirs.get(name)
      if (t && opponent) {
        // Taking a champion the opponent likes also denies it to them for the whole series.
        score += (t.games / opponent.games) * 0.5
        reasons.push(`Also denies ${opponent.name} (they played it ${t.games}×)`)
      }
    } else {
      const t = theirs.get(name)
      if (t && opponent) {
        score += (t.games / opponent.games) * 1.5
        reasons.unshift(`${opponent.name} played it ${t.games}× (won ${pct(t.wins, t.games)})`)
      }
    }

    out.push({ champion: name, score, reasons })
  }

  return out.sort((a, b) => b.score - a.score || championOrder.get(a.champion)! - championOrder.get(b.champion)!).slice(0, limit)
}
