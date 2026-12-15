// Loads the pro-play stats made by `npm run stats`. They are only available when you run
// the app on your own computer; if the file isn't there, the app works without stats.
import { useEffect, useState } from 'react'

export interface ChampStat {
  name: string
  games: number
  wins: number
}

export interface TeamStat {
  name: string
  games: number
  champions: ChampStat[]
}

export interface Stats {
  totalGames: number
  champions: ChampStat[]
  teams: TeamStat[]
}

export function useStats(): Stats | null {
  const [stats, setStats] = useState<Stats | null>(null)
  useEffect(() => {
    if (!import.meta.env.DEV) return
    fetch('/stats.json')
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => setStats(null))
  }, [])
  return stats
}

export const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '–')

/** Find a real team by the name typed in, ignoring case and spaces. */
export function findTeam(stats: Stats | null, typed: string): TeamStat | undefined {
  const key = typed.toLowerCase().replace(/\s+/g, '')
  if (!stats || !key) return undefined
  return stats.teams.find((t) => t.name.toLowerCase().replace(/\s+/g, '') === key)
}
