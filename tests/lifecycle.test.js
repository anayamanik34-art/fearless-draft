import assert from 'node:assert/strict'
import test from 'node:test'
import { CHAMPIONS } from '../src/data/champions.ts'
import {
  advanceSeries,
  chooseChampion,
  DRAFT_ORDER,
  newSeries,
  nextStepIndex,
  NO_BAN,
  seriesWinner,
  setGameWinner,
  swapGameSides,
  teamOnSide,
  undoDraftAction,
  unavailableChampions,
} from '../src/draft/rules.ts'

function finishDraft(series) {
  let current = series
  let index = nextStepIndex(current.games[current.currentGame])
  while (index !== -1) {
    const kind = DRAFT_ORDER[index].kind
    const champion = kind === 'ban'
      ? NO_BAN
      : CHAMPIONS.find((name) => !unavailableChampions(current, current.currentGame).has(name))
    assert.ok(champion, 'an available champion should exist for every pick')
    current = chooseChampion(current, champion)
    index = nextStepIndex(current.games[current.currentGame])
  }
  return current
}

test('unavailable picks are rejected while a previous-game ban expires and picks stay locked', () => {
  const firstGame = newSeries().games[0]
  firstGame.actions[0] = 'Garen'
  firstGame.actions[6] = 'Ahri'
  const series = { ...newSeries(), games: [firstGame, newSeries().games[0]], currentGame: 1 }

  assert.equal(chooseChampion(series, 'Ahri'), series)
  assert.equal(unavailableChampions(series, 1).get('Ahri').reason, 'fearless')
  assert.equal(unavailableChampions(series, 1).has('Garen'), false)

  const afterExpiredBan = chooseChampion(series, 'Garen')
  assert.equal(afterExpiredBan.games[1].actions[0], 'Garen')
  assert.equal(chooseChampion(afterExpiredBan, 'Garen'), afterExpiredBan)
})

test('undo removes a normal action, a skipped ban, and the final action while clearing the winner', () => {
  let series = newSeries()
  series = chooseChampion(series, NO_BAN)
  series = chooseChampion(series, 'Aatrox')
  series = undoDraftAction(series)
  assert.deepEqual(series.games[0].actions.slice(0, 2), [NO_BAN, null])
  series = undoDraftAction(series)
  assert.deepEqual(series.games[0].actions.slice(0, 2), [null, null])

  series = finishDraft(series)
  series = setGameWinner(series, 'A')
  series = undoDraftAction(series)
  assert.equal(series.games[0].actions[19], null)
  assert.equal(series.games[0].winner, null)
})

test('side swapping changes side ownership without changing draft actions', () => {
  const series = newSeries()
  series.games[0].actions[0] = 'Garen'
  const swapped = swapGameSides(series)

  assert.equal(swapped.games[0].blueTeam, 'B')
  assert.equal(teamOnSide(swapped.games[0], 'blue'), 'B')
  assert.equal(teamOnSide(swapped.games[0], 'red'), 'A')
  assert.deepEqual(swapped.games[0].actions, series.games[0].actions)
})

test('winner selection advances loser to blue and stops after the best-of-three winner', () => {
  let series = finishDraft(newSeries(3))
  series = setGameWinner(series, 'A')
  assert.equal(series.games[0].winner, 'A')
  series = advanceSeries(series)
  assert.equal(series.currentGame, 1)
  assert.equal(series.games[1].blueTeam, 'B')

  series = finishDraft(series)
  series = setGameWinner(series, 'B')
  series = advanceSeries(series)
  assert.equal(series.currentGame, 2)
  assert.equal(series.games[2].blueTeam, 'A')

  series = finishDraft(series)
  series = setGameWinner(series, 'A')
  assert.equal(seriesWinner(series), 'A')
  assert.equal(advanceSeries(series), series)
  assert.equal(series.games.length, 3)
})

test('a series cannot advance without a selected winner', () => {
  const series = newSeries()
  assert.equal(advanceSeries(series), series)
})