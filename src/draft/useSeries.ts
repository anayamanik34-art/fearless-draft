// Keeps the series in React state and saves it in the browser (localStorage),
// so a refresh doesn't lose the draft.
import { practiceSeries } from './practice'
import { useEffect, useState } from 'react'
import {
  DRAFT_ORDER,
  DEFAULT_TEAM_COLORS,
  NO_BAN,
  newGame,
  newSeries,
  nextStepIndex,
  seriesWinner,
  unavailableChampions,
  type Series,
  type TeamKey,
} from './rules'

const STORAGE_KEY = 'fearless-draft:series:v1'

function storedColor(color: unknown, fallback: string): string {
  return typeof color === 'string' && /^#[\da-f]{6}$/i.test(color) ? color : fallback
}

function load(): Series {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const s = JSON.parse(raw) as Series
      if (Array.isArray(s.games) && s.games.length > 0) {
        return {
          ...s,
          teamColors: {
            A: storedColor(s.teamColors?.A, DEFAULT_TEAM_COLORS.A),
            B: storedColor(s.teamColors?.B, DEFAULT_TEAM_COLORS.B),
          },
        }
      }
    }
  } catch {
    // Broken saved data: start fresh.
  }
  return newSeries()
}

export function useSeries(practice = false) {
  const [series, setSeries] = useState<Series>(practice ? practiceSeries : load)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (practice) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(series))
      if (saveFailed) queueMicrotask(() => setSaveFailed(false))
    } catch {
      if (!saveFailed) queueMicrotask(() => setSaveFailed(true))
    }
  }, [series, practice, saveFailed])

  const game = series.games[series.currentGame]

  // Earlier games are read-only: changing them could break the Fearless locks of later games.
  const isLatest = series.currentGame === series.games.length - 1

  function updateGame(fn: (g: typeof game) => typeof game) {
    setSeries((s) => {
      if (s.currentGame !== s.games.length - 1) return s
      return { ...s, games: s.games.map((g, i) => (i === s.currentGame ? fn(g) : g)) }
    })
  }

  return {
    series, saveFailed,
    game,
    isLatest,
    stepIndex: nextStepIndex(game),

    choose(champion: string) {
      const i = nextStepIndex(game)
      if (i === -1) return
      if (champion !== NO_BAN && unavailableChampions(series, series.currentGame).has(champion)) return
      if (champion === NO_BAN && DRAFT_ORDER[i].kind !== 'ban') return
      updateGame((g) => ({ ...g, actions: g.actions.map((a, j) => (j === i ? champion : a)) }))
    },

    undo() {
      const next = nextStepIndex(game)
      const last = next === -1 ? DRAFT_ORDER.length - 1 : next - 1
      if (last < 0) return
      updateGame((g) => ({ ...g, winner: null, actions: g.actions.map((a, j) => (j === last ? null : a)) }))
    },

    swapSides() {
      updateGame((g) => ({ ...g, blueTeam: g.blueTeam === 'A' ? 'B' : 'A' }))
    },

    setWinner(team: TeamKey | null) {
      updateGame((g) => ({ ...g, winner: team }))
    },

    /** Start the next game. The loser of this game gets blue side by default (they can swap). */
    nextGame() {
      setSeries((s) => {
        const cur = s.games[s.currentGame]
        if (!cur.winner || seriesWinner(s)) return s
        if (s.currentGame < s.games.length - 1) return { ...s, currentGame: s.currentGame + 1 }
        const loser: TeamKey = cur.winner === 'A' ? 'B' : 'A'
        return { ...s, games: [...s.games, newGame(loser)], currentGame: s.currentGame + 1 }
      })
    },

    goToGame(index: number) {
      setSeries((s) => (index >= 0 && index < s.games.length ? { ...s, currentGame: index } : s))
    },

    renameTeam(team: TeamKey, name: string) {
      setSeries((s) => ({ ...s, teamNames: { ...s.teamNames, [team]: name } }))
    },

    setTeamColor(team: TeamKey, color: string) {
      setSeries((s) => ({ ...s, teamColors: { ...s.teamColors, [team]: color } }))
    },

    reset(bestOf: 3 | 5) {
      setSeries((s) => ({ ...newSeries(bestOf), teamNames: s.teamNames, teamColors: s.teamColors }))
    },
  }
}
