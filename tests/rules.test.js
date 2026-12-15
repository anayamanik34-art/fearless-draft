import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEFAULT_TEAM_COLORS,
  DRAFT_ORDER,
  NO_BAN,
  newGame,
  newSeries,
  nextStepIndex,
  picksInSeries,
  seriesWinner,
  teamOnSide,
  unavailableChampions,
  winsFor,
} from '../src/draft/rules.ts'

test('a new series has the standard team defaults and first game', () => {
  const series = newSeries()

  assert.deepEqual(DEFAULT_TEAM_COLORS, { A: '#38bdf8', B: '#f43f5e' })
  assert.deepEqual(series.teamNames, { A: 'Team A', B: 'Team B' })
  assert.deepEqual(series.teamColors, DEFAULT_TEAM_COLORS)
  assert.equal(series.bestOf, 3)
  assert.equal(series.currentGame, 0)
  assert.equal(series.games[0].blueTeam, 'A')
  assert.equal(series.games[0].actions.length, DRAFT_ORDER.length)
})

test('draft order contains 20 steps with five bans and five picks per side', () => {
  assert.equal(DRAFT_ORDER.length, 20)

  for (const side of ['blue', 'red']) {
    assert.equal(DRAFT_ORDER.filter((step) => step.side === side && step.kind === 'ban').length, 5)
    assert.equal(DRAFT_ORDER.filter((step) => step.side === side && step.kind === 'pick').length, 5)
  }

  assert.deepEqual(DRAFT_ORDER.slice(6, 12).map(({ side, kind, slot }) => [side, kind, slot]), [
    ['blue', 'pick', 1],
    ['red', 'pick', 1],
    ['red', 'pick', 2],
    ['blue', 'pick', 2],
    ['blue', 'pick', 3],
    ['red', 'pick', 3],
  ])
})

test('teamOnSide maps each game side relative to its blue team', () => {
  assert.equal(teamOnSide(newGame('A'), 'blue'), 'A')
  assert.equal(teamOnSide(newGame('A'), 'red'), 'B')
  assert.equal(teamOnSide(newGame('B'), 'blue'), 'B')
  assert.equal(teamOnSide(newGame('B'), 'red'), 'A')
})

test('nextStepIndex finds the first empty step and returns -1 for a finished draft', () => {
  const game = newGame('A')

  assert.equal(nextStepIndex(game), 0)
  game.actions[0] = 'Ahri'
  assert.equal(nextStepIndex(game), 1)
  game.actions.fill(NO_BAN)
  assert.equal(nextStepIndex(game), -1)
})

test('series scoring requires the majority of wins for each format', () => {
  const series = newSeries(3)

  assert.equal(winsFor(series, 'A'), 0)
  assert.equal(seriesWinner(series), null)

  series.games[0].winner = 'A'
  series.games.push({ ...newGame('B'), winner: 'B' })
  assert.equal(winsFor(series, 'A'), 1)
  assert.equal(winsFor(series, 'B'), 1)
  assert.equal(seriesWinner(series), null)

  series.games.push({ ...newGame('A'), winner: 'A' })
  assert.equal(seriesWinner(series), 'A')

  const bestOfFive = newSeries(5)
  bestOfFive.games = Array.from({ length: 2 }, () => ({ ...newGame('A'), winner: 'B' }))
  assert.equal(seriesWinner(bestOfFive), null)
  bestOfFive.games.push({ ...newGame('B'), winner: 'B' })
  assert.equal(seriesWinner(bestOfFive), 'B')
})

test('picksInSeries records picks but not bans or skipped bans, keeping the first occurrence', () => {
  const firstGame = newGame('A')
  firstGame.actions[0] = 'Garen'
  firstGame.actions[6] = 'Ahri'
  firstGame.actions[7] = 'Jinx'
  firstGame.actions[10] = NO_BAN

  const secondGame = newGame('B')
  secondGame.actions[6] = 'Ahri'
  secondGame.actions[7] = 'Yasuo'

  const picks = picksInSeries({ ...newSeries(), games: [firstGame, secondGame] })

  assert.deepEqual([...picks], [
    ['Ahri', { game: 1, team: 'A' }],
    ['Jinx', { game: 1, team: 'B' }],
    ['Yasuo', { game: 2, team: 'A' }],
  ])
})

test('unavailable champions distinguish Fearless locks from current-game picks and bans', () => {
  const earlierGame = newGame('A')
  earlierGame.actions[0] = 'Garen'
  earlierGame.actions[6] = 'KaiSa'
  earlierGame.actions[7] = 'Jinx'

  const currentGame = newGame('B')
  currentGame.actions[0] = 'Ahri'
  currentGame.actions[1] = 'LeeSin'
  currentGame.actions[6] = 'Ezreal'
  currentGame.actions[7] = NO_BAN
  currentGame.actions[8] = 'KaiSa'

  const unavailable = unavailableChampions(
    { ...newSeries(), games: [earlierGame, currentGame] },
    1,
  )

  assert.deepEqual(unavailable.get('KaiSa'), { reason: 'fearless', game: 1, team: 'A' })
  assert.deepEqual(unavailable.get('Jinx'), { reason: 'fearless', game: 1, team: 'B' })
  assert.deepEqual(unavailable.get('Ahri'), { reason: 'banned', team: 'B' })
  assert.deepEqual(unavailable.get('LeeSin'), { reason: 'banned', team: 'A' })
  assert.deepEqual(unavailable.get('Ezreal'), { reason: 'picked', team: 'B' })
  assert.equal(unavailable.has('Garen'), false)
  assert.equal(unavailable.has(NO_BAN), false)
})
import { practiceSeries, sample } from '../src/draft/practice.ts'
import { CHAMPIONS } from '../src/data/champions.ts'

test('practice opens Game 2 with ten prior picks locked and all ten bans available', () => {
  const s = practiceSeries()
  const locked = unavailableChampions(s, 1)
  assert.equal(locked.size, 10)
  assert.equal(nextStepIndex(s.games[1]), 0)
  assert.equal(new Set(s.games[0].actions).size, 20)
  s.games[0].actions.forEach((c, i) => {
    assert.ok(CHAMPIONS.includes(c))
    assert.equal(locked.has(c), DRAFT_ORDER[i].kind === 'pick')
  })
})

test('fictional stats have five picks per team game and valid champion names', () => {
  for (const t of sample.teams) {
    assert.equal(t.champions.reduce((n,c) => n+c.games,0), t.games*5)
    for (const c of t.champions) {
      assert.ok(CHAMPIONS.includes(c.name))
      assert.ok(c.wins <= c.games)
    }
  }
})
