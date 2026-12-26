import assert from 'node:assert/strict'
import test from 'node:test'
import { parseSavedSeries, saveSeries, SERIES_STORAGE_KEY } from '../src/draft/persistence.ts'
import { practiceSeries } from '../src/draft/practice.ts'
import { DEFAULT_TEAM_COLORS, newSeries, NO_BAN } from '../src/draft/rules.ts'

const encode = (value) => JSON.stringify(value)

test('valid saved series are restored without losing draft progress or settings', () => {
  const series = newSeries(5)
  series.teamNames = { A: 'Blue Comets', B: 'Red Foxes' }
  series.teamColors = { A: '#112233', B: '#aabbcc' }
  series.games[0].actions[0] = 'Aatrox'
  series.games[0].actions[1] = NO_BAN

  assert.deepEqual(parseSavedSeries(encode(series)), series)
})

test('valid multi-game saves with an active later game are preserved', () => {
  const series = practiceSeries()

  assert.deepEqual(parseSavedSeries(encode(series)), series)
})

test('missing optional colors keep the existing default-color recovery', () => {
  const series = newSeries()
  delete series.teamColors

  assert.deepEqual(parseSavedSeries(encode(series))?.teamColors, DEFAULT_TEAM_COLORS)
})

test('malformed JSON and unsupported top-level structures are rejected', () => {
  for (const raw of ['{', 'null', '[]', '"series"', encode({ games: [] })]) {
    assert.equal(parseSavedSeries(raw), null, `expected ${raw} to be rejected`)
  }
})

test('missing required fields and invalid current-game indexes are rejected', () => {
  const valid = newSeries()
  const cases = [
    { ...valid, bestOf: undefined },
    { ...valid, teamNames: undefined },
    { ...valid, currentGame: undefined },
    { ...valid, currentGame: -1 },
    { ...valid, currentGame: 1 },
    { ...valid, currentGame: 0.5 },
    { ...valid, games: [] },
  ]

  for (const series of cases) assert.equal(parseSavedSeries(encode(series)), null)
})

test('invalid game structures and actions are rejected', () => {
  const invalidCases = [
    (series) => { series.games[0].blueTeam = 'C' },
    (series) => { delete series.games[0].actions },
    (series) => { delete series.games[0].winner },
    (series) => { series.games[0].actions.pop() },
    (series) => { series.games[0].actions[0] = 'Not a champion' },
    (series) => { series.games[0].actions[6] = NO_BAN },
    (series) => { series.games[0].actions[0] = 42 },
    (series) => { series.games[0].actions[1] = 'Aatrox' },
    (series) => { series.games[0].actions[1] = 'Ahri' },
    (series) => { series.games[0].winner = 'C' },
    (series) => { series.games[0].winner = 'A' },
  ]

  for (const makeInvalid of invalidCases) {
    const series = newSeries()
    makeInvalid(series)
    assert.equal(parseSavedSeries(encode(series)), null)
  }
})

test('a later game cannot reuse a champion picked in an earlier game', () => {
  const series = practiceSeries()
  series.games[1].actions.splice(0, 6, ...Array(6).fill(NO_BAN))
  series.games[1].actions[6] = 'Ahri'

  assert.equal(parseSavedSeries(encode(series)), null)
})

test("practice mode never overwrites the user's saved series", () => {
  const savedSeries = newSeries()
  savedSeries.teamNames.A = 'Saved Team'
  const values = new Map([[SERIES_STORAGE_KEY, encode(savedSeries)]])
  const storage = { setItem: (key, value) => values.set(key, value) }

  saveSeries(practiceSeries(), true, () => {
    throw new Error('practice mode should not access browser storage')
  })

  assert.equal(values.get(SERIES_STORAGE_KEY), encode(savedSeries))

  savedSeries.teamNames.A = 'Updated Team'
  saveSeries(savedSeries, false, () => storage)
  assert.equal(values.get(SERIES_STORAGE_KEY), encode(savedSeries))
})