import { CHAMPIONS } from '../data/champions.ts'
import { DEFAULT_TEAM_COLORS, DRAFT_ORDER, NO_BAN, type Series, type TeamKey } from './rules.ts'

export const SERIES_STORAGE_KEY = 'fearless-draft:series:v1'

function storedColor(color: unknown, fallback: string): string {
  return typeof color === 'string' && /^#[\da-f]{6}$/i.test(color) ? color : fallback
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isTeamKey(value: unknown): value is TeamKey {
  return value === 'A' || value === 'B'
}

function isValidSeries(value: unknown): value is Series {
  if (!isRecord(value) || (value.bestOf !== 3 && value.bestOf !== 5)) return false
  if (!isRecord(value.teamNames) || typeof value.teamNames.A !== 'string' || typeof value.teamNames.B !== 'string') return false
  if (!Array.isArray(value.games) || value.games.length === 0 || value.games.length > value.bestOf) return false
  if (!Number.isInteger(value.currentGame) || (value.currentGame as number) < 0 || (value.currentGame as number) >= value.games.length) return false

  const champions = new Set(CHAMPIONS)
  const fearlessPicks = new Set<string>()
  for (const game of value.games) {
    if (!isRecord(game) || !isTeamKey(game.blueTeam)) return false
    if (game.winner !== null && !isTeamKey(game.winner)) return false
    if (!Array.isArray(game.actions) || game.actions.length !== DRAFT_ORDER.length) return false

    let hasEmptyStep = false
    let validActions = true
    const gameChampions = new Set<string>()
    game.actions.forEach((action, index) => {
      if (action === null) {
        hasEmptyStep = true
        return
      }
      if (hasEmptyStep) {
        validActions = false
        return
      }
      if (typeof action !== 'string') {
        validActions = false
        return
      }
      if (action === NO_BAN) {
        if (DRAFT_ORDER[index].kind !== 'ban') validActions = false
        return
      }
      if (!champions.has(action) || gameChampions.has(action) || fearlessPicks.has(action)) {
        validActions = false
        return
      }
      gameChampions.add(action)
      if (DRAFT_ORDER[index].kind === 'pick') fearlessPicks.add(action)
    })

    if (!validActions) return false
    if (game.winner !== null && game.actions.includes(null)) return false
    if (game.winner === null && value.games.indexOf(game) < value.games.length - 1) return false
  }
  return true
}

export function parseSavedSeries(raw: string | null): Series | null {
  try {
    if (!raw) return null
    const saved: unknown = JSON.parse(raw)
    if (!isValidSeries(saved)) return null
    return {
      ...saved,
      teamColors: {
        A: storedColor(saved.teamColors?.A, DEFAULT_TEAM_COLORS.A),
        B: storedColor(saved.teamColors?.B, DEFAULT_TEAM_COLORS.B),
      }
    }
  } catch {
    return null
  }
}

export function saveSeries(series: Series, practice: boolean, getStorage: () => Pick<Storage, 'setItem'>): void {
  if (practice) return
  getStorage().setItem(SERIES_STORAGE_KEY, JSON.stringify(series))
}