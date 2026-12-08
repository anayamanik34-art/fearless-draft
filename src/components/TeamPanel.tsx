import { DRAFT_ORDER, NO_BAN, type Game, type Side } from '../draft/rules'

interface Props {
  side: Side
  teamName: string
  game: Game
  stepIndex: number
}

const sideStyles = {
  blue: { title: 'text-sky-300', border: 'border-sky-500', bg: 'bg-sky-950/40' },
  red: { title: 'text-rose-300', border: 'border-rose-500', bg: 'bg-rose-950/40' },
}

/** One team's bans and picks for the current game. */
export function TeamPanel({ side, teamName, game, stepIndex }: Props) {
  const s = sideStyles[side]
  const steps = DRAFT_ORDER.map((step, i) => ({ ...step, i })).filter((st) => st.side === side)
  const bans = steps.filter((st) => st.kind === 'ban')
  const picks = steps.filter((st) => st.kind === 'pick')

  return (
    <section className={`rounded-xl border ${s.border} ${s.bg} p-4 space-y-4`}>
      <header>
        <p className={`text-xs uppercase tracking-widest ${s.title}`}>{side} side</p>
        <h2 className="text-xl font-semibold truncate">{teamName}</h2>
      </header>

      <div>
        <p className="text-xs text-slate-400 mb-1">Bans</p>
        <div className="grid grid-cols-5 gap-1">
          {bans.map((st) => (
            <Slot key={st.i} value={game.actions[st.i]} active={st.i === stepIndex} small />
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs text-slate-400 mb-1">Picks</p>
        <ol className="space-y-1">
          {picks.map((st) => (
            <li key={st.i} className="flex items-center gap-2">
              <span className="w-6 text-xs text-slate-500">P{st.slot}</span>
              <Slot value={game.actions[st.i]} active={st.i === stepIndex} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Slot({ value, active, small }: { value: string | null; active: boolean; small?: boolean }) {
  const text = value === NO_BAN ? 'No ban' : (value ?? '')
  return (
    <div
      title={text}
      className={[
        'flex-1 rounded-md border px-2 truncate',
        small ? 'h-9 text-[11px] leading-9 text-center' : 'h-10 leading-10 text-sm',
        active ? 'border-amber-400 bg-amber-400/10 animate-pulse' : 'border-slate-700 bg-slate-900',
        value === NO_BAN ? 'text-slate-500 italic' : '',
        small && value && value !== NO_BAN ? 'line-through text-slate-300' : '',
      ].join(' ')}
    >
      {text}
    </div>
  )
}
