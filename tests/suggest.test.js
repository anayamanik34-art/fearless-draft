import assert from 'node:assert/strict'
import test from 'node:test'
import { CHAMPIONS } from '../src/data/champions.ts'
import { suggest } from '../src/draft/suggest.ts'

const stats = {
  totalGames: 100,
  champions: [
    { name: 'Aatrox', games: 20, wins: 12 },
    { name: 'Ahri', games: 20, wins: 12 },
    { name: 'Akali', games: 10, wins: 5 },
  ],
  teams: [],
}

test('pick ranking combines pro rates and team comfort, filters unavailable champions, and explains the score', () => {
  const results = suggest({
    kind: 'pick',
    stats,
    unavailable: new Map([['Akali', { reason: 'fearless', game: 1, team: 'A' }]]),
    team: { name: 'Blue', games: 10, champions: [{ name: 'Aatrox', games: 4, wins: 3 }] },
    opponent: { name: 'Red', games: 10, champions: [{ name: 'Aatrox', games: 2, wins: 1 }, { name: 'Ahri', games: 5, wins: 3 }] },
  })

  assert.deepEqual(results.map(({ champion }) => champion), ['Aatrox', 'Ahri'])
  assert.ok(Math.abs(results[0].score - (20 / 100 + ((17 / 30 - 0.5) * 0.5) + 0.6 + 0.1)) < 1e-12)
  assert.deepEqual(results[0].reasons, [
    'Blue played it 4× (won 75%)',
    'Picked in 20% of recorded games, won 60%',
    'Also denies Red (they played it 2×)',
  ])
})

test('ban ranking prioritizes opponent comfort and explains pro and opponent rates', () => {
  const results = suggest({
    kind: 'ban',
    stats,
    unavailable: new Map(),
    opponent: { name: 'Red', games: 10, champions: [{ name: 'Aatrox', games: 2, wins: 1 }, { name: 'Ahri', games: 5, wins: 3 }] },
  })

  assert.deepEqual(results.map(({ champion }) => champion), ['Ahri', 'Aatrox', 'Akali'])
  assert.ok(Math.abs(results[0].score - (20 / 100 + ((17 / 30 - 0.5) * 0.5) + 0.75)) < 1e-12)
  assert.deepEqual(results[0].reasons, [
    'Red played it 5× (won 60%)',
    'Picked in 20% of recorded games, won 60%',
  ])

  const filtered = suggest({
    kind: 'ban',
    stats,
    unavailable: new Map([['Ahri', { reason: 'picked', team: 'A' }]]),
  })
  assert.equal(filtered.some(({ champion }) => champion === 'Ahri'), false)
})

test('equal scores are ordered by champion catalog rather than stats input order', () => {
  const tied = { totalGames: 100, champions: [stats.champions[1], stats.champions[0]], teams: [] }
  const results = suggest({ kind: 'pick', stats: tied, unavailable: new Map() })

  assert.deepEqual(results.map(({ champion }) => champion), ['Aatrox', 'Ahri'])
  assert.ok(CHAMPIONS.indexOf(results[0].champion) < CHAMPIONS.indexOf(results[1].champion))
})

test('missing or empty statistics produce no suggestions', () => {
  assert.deepEqual(suggest({ kind: 'pick', stats: null, unavailable: new Map() }), [])
  assert.deepEqual(suggest({ kind: 'ban', stats: { totalGames: 0, champions: [], teams: [] }, unavailable: new Map() }), [])
})