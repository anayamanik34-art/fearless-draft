import { DRAFT_ORDER, NO_BAN, type Game, type Side, type Unavailable } from '../draft/rules'
import { championImage } from '../data/championImage'
import { pct, type TeamStat } from '../draft/useStats'

interface Props {
  side: Side
  teamName: string
  teamColor: string
  game: Game
  stepIndex: number
  /** This team's pro-play history, if the name matches a real team. */
  teamStat?: TeamStat
  unavailable: Map<string, Unavailable>
}

const sideStyles = {
  blue: { title: 'text-sky-300', bg: 'bg-sky-950/40' },
  red: { title: 'text-rose-300', bg: 'bg-rose-950/40' },
}

/** One team's bans and picks for the current game. */
export function TeamPanel({ side, teamName, teamColor, game, stepIndex, teamStat, unavailable }: Props) {
  const s = sideStyles[side]
  const steps = DRAFT_ORDER.map((step, i) => ({ ...step, i })).filter((st) => st.side === side)
  const bans = steps.filter((st) => st.kind === 'ban')
  const picks = steps.filter((st) => st.kind === 'pick')

  return (
    <section className={`rounded-xl border ${s.bg} p-4 space-y-4`} style={{ borderColor: teamColor }}>
      <header>
        <p className={`text-xs uppercase tracking-widest ${s.title}`}>{side} side</p>
        <h2 className="text-xl font-semibold truncate" style={{ color: teamColor }}>{teamName}</h2>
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
              <Slot value={game.actions[st.i]} active={st.i === stepIndex} showChampionImage />
            </li>
          ))}
        </ol>
      </div>

      {teamStat && (
        <div>
          <p className="text-xs text-slate-400 mb-1" title="From this team's pro games in the hackathon data">
            Most played in pro ({teamStat.games} games)
          </p>
          <ul className="space-y-0.5 text-sm">
            {teamStat.champions.slice(0, 8).map((c) => {
              const u = unavailable.get(c.name)
              return (
                <li
                  key={c.name}
                  title={u?.reason === 'fearless' ? `Locked: picked in Game ${u.game}` : u ? `Already ${u.reason} this game` : ''}
                  className={`flex justify-between gap-2 ${u ? 'text-slate-600 line-through' : ''}`}
                >
                  <span className="truncate">
                    {u?.reason === 'fearless' && '🔒 '}
                    {c.name}
                  </span>
                  <span className="text-slate-500 shrink-0">
                    {c.games}× · {pct(c.wins, c.games)} won
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}

function Slot({ value, active, small, showChampionImage }: { value: string | null; active: boolean; small?: boolean; showChampionImage?: boolean }) {
  const text = value === NO_BAN ? 'No ban' : (value ?? '')
  const hasChampionImage = showChampionImage && value !== null && value !== NO_BAN
  return (
    <div
      title={text}
      className={[
        'flex-1 rounded-md border px-2 truncate',
        hasChampionImage ? 'flex items-center gap-2 text-left' : '',
        small ? 'h-9 text-[11px] leading-9 text-center' : 'h-10 leading-10 text-sm',
        active ? 'border-amber-400 bg-amber-400/10 animate-pulse' : 'border-slate-700 bg-slate-900',
        value === NO_BAN ? 'text-slate-500 italic' : '',
        small && value && value !== NO_BAN ? 'line-through text-slate-300' : '',
      ].join(' ')}
    >
      {hasChampionImage && (
        <img
          src={`https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${championImage(value)}.png`}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="size-8 rounded object-cover"
        />
      )}
      <span className={hasChampionImage ? 'min-w-0 truncate' : ''}>{text}</span>
    </div>
  )
}
