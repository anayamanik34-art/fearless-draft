import { useMemo, useState } from 'react'
import { CHAMPIONS } from '../data/champions'
import type { TeamKey, Unavailable } from '../draft/rules'

interface Props {
  unavailable: Map<string, Unavailable>
  teamNames: Record<TeamKey, string>
  disabled: boolean
  onChoose: (champion: string) => void
}

/** Searchable grid of champion names. Locked ones are greyed out with the reason on hover. */
export function ChampionGrid({ unavailable, teamNames, disabled, onChoose }: Props) {
  const [query, setQuery] = useState('')
  const [hideLocked, setHideLocked] = useState(false)

  const shown = useMemo(() => {
    const q = simplify(query)
    return CHAMPIONS.filter((c) => simplify(c).includes(q)).filter((c) => !(hideLocked && unavailable.has(c)))
  }, [query, hideLocked, unavailable])

  function reasonText(u: Unavailable): string {
    if (u.reason === 'fearless') return `Fearless: picked by ${teamNames[u.team]} in Game ${u.game}`
    if (u.reason === 'picked') return `Picked by ${teamNames[u.team]} this game`
    return `Banned by ${teamNames[u.team]} this game`
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            // Press Enter to choose the only available match.
            const free = shown.filter((c) => !unavailable.has(c))
            if (e.key === 'Enter' && free.length === 1 && !disabled) {
              onChoose(free[0])
              setQuery('')
            }
          }}
          placeholder="Search champions…"
          className="flex-1 min-w-48 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 outline-none focus:border-amber-400"
        />
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <input type="checkbox" checked={hideLocked} onChange={(e) => setHideLocked(e.target.checked)} />
          Hide unavailable
        </label>
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-1.5 max-h-[60vh] overflow-y-auto pr-1">
        {shown.map((c) => {
          const u = unavailable.get(c)
          const fearless = u?.reason === 'fearless'
          return (
            <button
              key={c}
              type="button"
              disabled={disabled || !!u}
              title={u ? reasonText(u) : c}
              onClick={() => {
                onChoose(c)
                setQuery('')
              }}
              className={[
                'rounded-md border px-2 py-2 text-sm truncate text-left transition-colors',
                u
                  ? fearless
                    ? 'border-slate-800 bg-slate-900/60 text-slate-600 line-through cursor-not-allowed'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500 cursor-not-allowed'
                  : 'border-slate-700 bg-slate-800 hover:border-amber-400 hover:bg-slate-700',
                disabled && !u ? 'opacity-50 cursor-not-allowed hover:border-slate-700 hover:bg-slate-800' : '',
              ].join(' ')}
            >
              {fearless && <span aria-hidden>🔒 </span>}
              {c}
            </button>
          )
        })}
        {shown.length === 0 && <p className="text-slate-500 col-span-full">No champions match “{query}”.</p>}
      </div>
    </div>
  )
}

/** Lowercase and drop spaces/punctuation so "khazix" finds "Kha'Zix". */
function simplify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}
