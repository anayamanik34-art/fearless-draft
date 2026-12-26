// Keeps the series in React state and saves it in the browser (localStorage),
// so a refresh doesn't lose the draft.
import { practiceSeries } from './practice'
import { parseSavedSeries, saveSeries, SERIES_STORAGE_KEY } from './persistence'
import { useEffect, useState } from 'react'
import {
  advanceSeries,
  chooseChampion,
  newSeries,
  nextStepIndex,
  setGameWinner,
  swapGameSides,
  undoDraftAction,
  type Series,
  type TeamKey,
} from './rules'

function load(): Series {
  try {
    return parseSavedSeries(localStorage.getItem(SERIES_STORAGE_KEY)) ?? newSeries()
  } catch {
    // Broken saved data: start fresh.
  }
  return newSeries()
}

export function useSeries(practice = false) {
  const [series, setSeries] = useState<Series>(practice ? practiceSeries : load)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    try {
      saveSeries(series, practice, () => localStorage)
      if (saveFailed) queueMicrotask(() => setSaveFailed(false))
    } catch {
      if (!saveFailed) queueMicrotask(() => setSaveFailed(true))
    }
  }, [series, practice, saveFailed])

  const game = series.games[series.currentGame]

  // Earlier games are read-only: changing them could break the Fearless locks of later games.
  const isLatest = series.currentGame === series.games.length - 1

  return {
    series, saveFailed,
    game,
    isLatest,
    stepIndex: nextStepIndex(game),

    choose(champion: string) {
      setSeries((s) => chooseChampion(s, champion))
    },

    undo() {
      setSeries(undoDraftAction)
    },

    swapSides() {
      setSeries(swapGameSides)
    },

    setWinner(team: TeamKey | null) {
      setSeries((s) => setGameWinner(s, team))
    },

    /** Start the next game. The loser of this game gets blue side by default (they can swap). */
    nextGame() {
      setSeries(advanceSeries)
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
