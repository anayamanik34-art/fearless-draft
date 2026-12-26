// The rules of a Fearless Draft series. Plain functions, no React, so they are easy to test.

export type TeamKey = 'A' | 'B'
export type Side = 'blue' | 'red'
export type ActionKind = 'ban' | 'pick'

export const DEFAULT_TEAM_COLORS: Record<TeamKey, string> = { A: '#38bdf8', B: '#f43f5e' }

export interface DraftStep {
  side: Side
  kind: ActionKind
  /** 1-5: which ban or pick number this is for that side */
  slot: number
}

/** Standard pro draft order: 20 steps per game. */
export const DRAFT_ORDER: readonly DraftStep[] = [
  // Ban phase 1
  { side: 'blue', kind: 'ban', slot: 1 },
  { side: 'red', kind: 'ban', slot: 1 },
  { side: 'blue', kind: 'ban', slot: 2 },
  { side: 'red', kind: 'ban', slot: 2 },
  { side: 'blue', kind: 'ban', slot: 3 },
  { side: 'red', kind: 'ban', slot: 3 },
  // Pick phase 1
  { side: 'blue', kind: 'pick', slot: 1 },
  { side: 'red', kind: 'pick', slot: 1 },
  { side: 'red', kind: 'pick', slot: 2 },
  { side: 'blue', kind: 'pick', slot: 2 },
  { side: 'blue', kind: 'pick', slot: 3 },
  { side: 'red', kind: 'pick', slot: 3 },
  // Ban phase 2
  { side: 'red', kind: 'ban', slot: 4 },
  { side: 'blue', kind: 'ban', slot: 4 },
  { side: 'red', kind: 'ban', slot: 5 },
  { side: 'blue', kind: 'ban', slot: 5 },
  // Pick phase 2
  { side: 'red', kind: 'pick', slot: 4 },
  { side: 'blue', kind: 'pick', slot: 4 },
  { side: 'blue', kind: 'pick', slot: 5 },
  { side: 'red', kind: 'pick', slot: 5 },
]

/** A ban step can be skipped; we store that as this value. */
export const NO_BAN = '__none__'

export interface Game {
  /** Which team is on blue side this game. */
  blueTeam: TeamKey
  /** One entry per DRAFT_ORDER step: champion name, NO_BAN, or null if not done yet. */
  actions: (string | null)[]
  winner: TeamKey | null
}

export interface Series {
  bestOf: 3 | 5
  teamNames: Record<TeamKey, string>
  teamColors: Record<TeamKey, string>
  games: Game[]
  currentGame: number
}

export function newGame(blueTeam: TeamKey): Game {
  return { blueTeam, actions: DRAFT_ORDER.map(() => null), winner: null }
}

export function newSeries(bestOf: 3 | 5 = 3): Series {
  return {
    bestOf,
    teamNames: { A: 'Team A', B: 'Team B' },
    teamColors: { ...DEFAULT_TEAM_COLORS },
    games: [newGame('A')],
    currentGame: 0,
  }
}

export function teamOnSide(game: Game, side: Side): TeamKey {
  if (side === 'blue') return game.blueTeam
  return game.blueTeam === 'A' ? 'B' : 'A'
}

/** Index of the next empty step, or -1 when the draft is finished. */
export function nextStepIndex(game: Game): number {
  return game.actions.findIndex((a) => a === null)
}

export function winsFor(series: Series, team: TeamKey): number {
  return series.games.filter((g) => g.winner === team).length
}

export function seriesWinner(series: Series): TeamKey | null {
  const needed = Math.ceil(series.bestOf / 2)
  if (winsFor(series, 'A') >= needed) return 'A'
  if (winsFor(series, 'B') >= needed) return 'B'
  return null
}

/** Every champion picked so far in the series (all games, including the current one). */
export function picksInSeries(series: Series): Map<string, { game: number; team: TeamKey }> {
  const out = new Map<string, { game: number; team: TeamKey }>()
  series.games.forEach((game, gi) => {
    game.actions.forEach((champ, i) => {
      const step = DRAFT_ORDER[i]
      if (champ && champ !== NO_BAN && step.kind === 'pick' && !out.has(champ)) {
        out.set(champ, { game: gi + 1, team: teamOnSide(game, step.side) })
      }
    })
  })
  return out
}

export type Unavailable =
  | { reason: 'fearless'; game: number; team: TeamKey }
  | { reason: 'picked'; team: TeamKey }
  | { reason: 'banned'; team: TeamKey }

/**
 * Why each champion can't be chosen right now in game `gameIndex`.
 * Fearless rule: a champion picked in any earlier game of the series is locked for both teams.
 * Bans only last for the game they were made in.
 */
export function unavailableChampions(series: Series, gameIndex: number): Map<string, Unavailable> {
  const out = new Map<string, Unavailable>()

  series.games.slice(0, gameIndex).forEach((game, gi) => {
    game.actions.forEach((champ, i) => {
      const step = DRAFT_ORDER[i]
      if (champ && champ !== NO_BAN && step.kind === 'pick') {
        out.set(champ, { reason: 'fearless', game: gi + 1, team: teamOnSide(game, step.side) })
      }
    })
  })

  const game = series.games[gameIndex]
  game.actions.forEach((champ, i) => {
    if (!champ || champ === NO_BAN || out.has(champ)) return
    const step = DRAFT_ORDER[i]
    out.set(champ, { reason: step.kind === 'pick' ? 'picked' : 'banned', team: teamOnSide(game, step.side) })
  })

  return out
}

function updateLatestGame(series: Series, update: (game: Game) => Game): Series {
  if (series.currentGame !== series.games.length - 1) return series
  return {
    ...series,
    games: series.games.map((game, index) => index === series.currentGame ? update(game) : game),
  }
}

export function chooseChampion(series: Series, champion: string): Series {
  const game = series.games[series.currentGame]
  const index = nextStepIndex(game)
  if (index === -1) return series
  if (champion !== NO_BAN && unavailableChampions(series, series.currentGame).has(champion)) return series
  if (champion === NO_BAN && DRAFT_ORDER[index].kind !== 'ban') return series
  return updateLatestGame(series, (current) => ({
    ...current,
    actions: current.actions.map((action, actionIndex) => actionIndex === index ? champion : action),
  }))
}

export function undoDraftAction(series: Series): Series {
  const game = series.games[series.currentGame]
  const next = nextStepIndex(game)
  const last = next === -1 ? DRAFT_ORDER.length - 1 : next - 1
  if (last < 0) return series
  return updateLatestGame(series, (current) => ({
    ...current,
    winner: null,
    actions: current.actions.map((action, index) => index === last ? null : action),
  }))
}

export function swapGameSides(series: Series): Series {
  return updateLatestGame(series, (game) => ({
    ...game,
    blueTeam: game.blueTeam === 'A' ? 'B' : 'A',
  }))
}

export function setGameWinner(series: Series, winner: TeamKey | null): Series {
  return updateLatestGame(series, (game) => ({ ...game, winner }))
}

export function advanceSeries(series: Series): Series {
  const current = series.games[series.currentGame]
  if (!current.winner || seriesWinner(series)) return series
  if (series.currentGame < series.games.length - 1) {
    return { ...series, currentGame: series.currentGame + 1 }
  }
  const loser: TeamKey = current.winner === 'A' ? 'B' : 'A'
  return { ...series, games: [...series.games, newGame(loser)], currentGame: series.currentGame + 1 }
}
