// Shows how much of each team's comfort pool (their most-played pro champions) the Fearless rule
// has already taken away, and who took each one: the team itself, or the opponent.
import { championImage } from '../data/championImage'
import { picksInSeries, type Series, type TeamKey } from '../draft/rules'
import { findTeam, pct, type Stats } from '../draft/useStats'

const POOL_SIZE = 10

interface Props {
  series: Series
  stats: Stats
}

export function ComfortTracker({ series, stats }: Props) {
  const picked = picksInSeries(series)
  const names = series.teamNames
  const colors = series.teamColors
  const teams = (['A', 'B'] as TeamKey[]).map((key) => ({ key, stat: findTeam(stats, names[key]) }))

  if (teams.every((t) => !t.stat)) {
    return (
      <section className="rounded-lg border border-slate-800 p-4">
        <h2 className="font-semibold mb-1">🎯 Comfort picks lost to Fearless</h2>
        <p className="text-sm text-slate-500">
          Type a real team name above (for example Cloud9 Kia) to see how much of their usual champion pool is gone.
        </p>
      </section>
    )
  }

  return (
    <section className="rounded-lg border border-slate-800 p-4 space-y-3">
      <div>
        <h2 className="font-semibold">🎯 Comfort picks lost to Fearless</h2>
        <p className="text-xs text-slate-500">
          Each team's {POOL_SIZE} most-played champions in pro play, and which ones this series has already used up.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {teams.map(({ key, stat }) => {
          if (!stat) {
            return (
              <p key={key} className="text-sm text-slate-500">
                <span style={{ color: colors[key] }}>{names[key]}</span> isn't a team in the pro data.
              </p>
            )
          }
          const pool = stat.champions.slice(0, POOL_SIZE)
          const gone = pool.filter((c) => picked.has(c.name))
          const stolen = gone.filter((c) => picked.get(c.name)!.team !== key)

          return (
            <div key={key} className="min-w-0 space-y-2">
              <p className="text-sm">
                <span className="font-medium" style={{ color: colors[key] }}>
                  {stat.name}
                </span>{' '}
                <span className="text-slate-400">
                  has lost {gone.length} of {pool.length}
                  {stolen.length > 0 && `, ${stolen.length} taken by the opponent`}
                </span>
              </p>

              {/* How much of the pool is left */}
              <div className="h-2 rounded bg-slate-800 overflow-hidden flex" aria-hidden>
                <div className="bg-slate-500" style={{ width: `${(100 * (gone.length - stolen.length)) / pool.length}%` }} />
                <div className="bg-rose-500" style={{ width: `${(100 * stolen.length) / pool.length}%` }} />
              </div>

              <ul className="grid grid-cols-5 gap-1.5">
                {pool.map((c) => {
                  const p = picked.get(c.name)
                  const label = !p
                    ? `${c.name}: still available (${c.games} games, won ${pct(c.wins, c.games)})`
                    : p.team === key
                      ? `${c.name}: used by ${names[key]} in Game ${p.game}`
                      : `${c.name}: taken by ${names[p.team]} in Game ${p.game}`
                  return (
                    <li key={c.name} title={label} className="relative text-center">
                      <img
                        src={`https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${championImage(c.name)}.png`}
                        alt={label}
                        loading="lazy"
                        className={[
                          'mx-auto size-10 rounded object-cover border-2',
                          p ? 'grayscale opacity-40' : '',
                          p && p.team !== key ? 'border-rose-500' : 'border-transparent',
                        ].join(' ')}
                      />
                      <span className="block text-[10px] text-slate-400 truncate">
                        {p ? `G${p.game}` : `${c.games}×`}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-slate-500">
        Grey: already used. Red border: the opponent took it. Numbers show games played in pro, or the game it was used in.
      </p>
    </section>
  )
}
