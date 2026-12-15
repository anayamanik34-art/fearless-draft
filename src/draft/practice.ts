import { newGame, newSeries, type Series } from './rules.ts'
import type { Stats } from './useStats'

// Fictional series. Opening bans return to the pool in Game 2.
export function practiceSeries(): Series {
  const series = newSeries()
  series.teamNames = { A: 'Aurora Club', B: 'Ember Club' }
  series.games[0].actions = [
    'Akali', 'Annie', 'Jinx', 'Amumu', 'Ashe', 'Draven',
    'Ahri', 'Gnar', 'Vi', 'Jax', 'Sejuani', 'Azir',
    'Ezreal', 'Braum', 'Nami', 'Kai\'Sa',
    'Lucian', 'Miss Fortune', 'Leona', 'Alistar',
  ]
  series.games[0].winner = 'A'
  series.games.push(newGame('B'))
  series.currentGame = 1
  return series
}

// Two fictional teams, each with 20 games against other opponents.
// Rotate five picks through a pool of twenty, using only invented results.
export function practiceStats(pool: readonly string[]): Stats {
  const teams = ['Aurora Club', 'Ember Club'].map((name, index) => {
    const champions = pool.slice(index * 10, index * 10 + 20).map(name => ({ name, games: 0, wins: 0 }))
    for (let round = 0; round < 20; round++) {
      for (let slot = 0; slot < 5; slot++) {
        const pick = champions[((round < 10 ? round : 2 * (round - 10)) + slot * 3) % 20]
        pick.games++
        if ((round + index) % 3 !== 0) pick.wins++
      }
    }
    return { name, games: 20, champions: champions.sort((a,b) => b.games - a.games) }
  })
  const champions = pool.slice(0,30).map(name => {
    const rows = teams.flatMap(t => t.champions.filter(c => c.name === name))
    return { name, games: rows.reduce((n,c) => n+c.games,0), wins: rows.reduce((n,c) => n+c.wins,0) }
  })
  return { totalGames: 40, champions, teams }
}

export const sample = practiceStats(['Ahri','Jax','Vi','Gnar','Azir','Sejuani','Leona','Lucian','Alistar','Miss Fortune',
  'Akali','Ashe','Jinx','Annie','Draven','Ezreal','Nami','Braum','Amumu','Diana',
  'Sona','Zed','Lux','Bard','Sett','Karma','Lulu','Graves','Vayne','Riven'])
