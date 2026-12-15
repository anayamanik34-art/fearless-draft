import { sample } from './draft/practice'
import { CHAMPIONS } from './data/champions'
import { useMemo, useState } from 'react'
import { ChampionGrid } from './components/ChampionGrid'
import { TeamPanel } from './components/TeamPanel'
import { championImage } from './data/championImage'
import {
  DRAFT_ORDER,
  NO_BAN,
  seriesWinner,
  teamOnSide,
  unavailableChampions,
  winsFor,
  type TeamKey,
} from './draft/rules'
import { useSeries } from './draft/useSeries'
import { findTeam, useStats } from './draft/useStats'
import { suggest } from './draft/suggest'
import { Suggestions } from './components/Suggestions'
import { ComfortTracker } from './components/ComfortTracker'

const btn = 'rounded-md border border-slate-600 px-3 py-1 text-sm hover:bg-slate-800'

function App() {
  const [practice, setPractice] = useState(false)
  return <Board key={String(practice)} practice={practice} toggle={() => setPractice(!practice)} />
}

function Board({ practice, toggle }: { practice: boolean, toggle: () => void }) {
  const s = useSeries(practice)
  const local = useStats()
  const stats = practice ? sample : local
  const { series, game, stepIndex, isLatest } = s
  const names = series.teamNames
  const colors = series.teamColors
  const step = stepIndex === -1 ? null : DRAFT_ORDER[stepIndex]
  const draftDone = step === null
  const champWinner = seriesWinner(series)

  const unavailable = useMemo(() => unavailableChampions(series, series.currentGame), [series])
  const fearlessPool = [...unavailable].filter(([, u]) => u.reason === 'fearless')

  const blue = teamOnSide(game, 'blue')
  const red = teamOnSide(game, 'red')

  const suggestions = useMemo(() => {
    if (!stats || !step || !isLatest) return []
    const acting = teamOnSide(game, step.side)
    const other: TeamKey = acting === 'A' ? 'B' : 'A'
    return suggest({
      kind: step.kind,
      limit: practice ? 3 : 5,
      stats,
      unavailable,
      team: findTeam(stats, names[acting]),
      opponent: findTeam(stats, names[other]),
    })
  }, [practice, stats, step, isLatest, game, unavailable, names])

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl p-4 md:p-6 space-y-5">
        {/* Header: title, team names, series format */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Fearless Draft</h1>
            <p className="text-sm text-slate-400">
              Champions picked in earlier games are locked for the rest of the series.
            </p>
            <p className="text-sm text-slate-300">
              {practice ? 'Practice only · fictional teams and statistics. Changes are discarded on exit.' : stats
                ? `Pro stats from ${stats.totalGames} LCK, LEC, LTA and LCS games. Type a real team name to see their most-played champions.`
                : 'Practice with fictional data or start your own series below.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(['A', 'B'] as TeamKey[]).map((t) => (
              <div key={t} className="flex items-center gap-1">
                <input
                  type="color"
                  value={colors[t]}
                  onChange={(e) => s.setTeamColor(t, e.target.value)}
                  aria-label={`Team ${t} color`}
                  className="size-8 cursor-pointer rounded border border-slate-700 bg-slate-900 p-1"
                />
                <input
                  readOnly={practice}
                  maxLength={32}
                  value={names[t]}
                  onChange={(e) => s.renameTeam(t, e.target.value)}
                  aria-label={`Team ${t} name`}
                  list="pro-teams"
                  placeholder="Team name"
                  className="w-36 rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm"
                />
              </div>
            ))}
            {stats && (
              <datalist id="pro-teams">
                {stats.teams.map((t) => (
                  <option key={t.name} value={t.name} />
                ))}
              </datalist>
            )}
            <select
              value={series.bestOf}
              aria-label="Series length"
              onChange={(e) => {
                const bo = Number(e.target.value) as 3 | 5
                if (confirm(`Start a new Best of ${bo} series? The current series will be cleared.`)) s.reset(bo)
              }}
              className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm"
            >
              <option value={3}>Best of 3</option>
              <option value={5}>Best of 5</option>
            </select>
            <button
              onClick={() => confirm('Clear this series and start over?') && s.reset(series.bestOf)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm hover:bg-slate-800"
            >
              New series
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm">
          <button className="rounded-md bg-amber-400 px-3 py-2 font-semibold text-slate-950 hover:bg-amber-300" onClick={toggle}>
            {practice ? 'Exit practice' : 'Try Game 2'}
          </button>
          <strong>Game {series.currentGame + 1}</strong>
          <span>{CHAMPIONS.length - unavailable.size} available</span>
          <a href="#locks" className="text-amber-200 underline">{fearlessPool.length} Fearless locks</a>
          {stats && <a href="#comfort" className="underline">Team comfort picks</a>}
          {practice && <span className="text-amber-200">Fictional data</span>}
          {s.saveFailed && <span role="alert">Browser storage unavailable. Changes may be lost on refresh.</span>}
        </div>
        {/* Score and game tabs */}
        <nav className="flex flex-wrap items-center gap-3">
          <span className="text-lg font-semibold">
            <span style={{ color: colors.A }}>{names.A}</span> {winsFor(series, 'A')} – {winsFor(series, 'B')}{' '}
            <span style={{ color: colors.B }}>{names.B}</span>
          </span>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: series.bestOf }, (_, i) => {
              const g = series.games[i]
              return (
                <button
                  key={i}
                  disabled={!g}
                  onClick={() => s.goToGame(i)}
                  className={[
                    'rounded-md px-3 py-1 text-sm border',
                    i === series.currentGame ? 'border-amber-400 bg-amber-400/10' : 'border-slate-700',
                    g ? 'hover:bg-slate-800' : 'opacity-30 cursor-not-allowed',
                  ].join(' ')}
                >
                  Game {i + 1}
                  {g?.winner && <span style={{ color: colors[g.winner] }}> · {names[g.winner]}</span>}
                </button>
              )
            })}
          </div>
          {champWinner && (
            <span className="rounded-md bg-emerald-500/15 border border-emerald-500 px-3 py-1 text-sm text-emerald-300">
              🏆 <span style={{ color: colors[champWinner] }}>{names[champWinner]}</span> wins the series
            </span>
          )}
        </nav>

        {!isLatest && (
          <p className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300">
            You're looking at an earlier game, so it can't be changed.{' '}
            <button className="underline" onClick={() => s.goToGame(series.games.length - 1)}>
              Go to the current game
            </button>
          </p>
        )}

        {/* Whose turn it is, plus actions */}
        <div className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 flex flex-wrap items-center gap-3">
          {game.winner ? <p>Game {series.currentGame + 1} won by {names[game.winner]}</p> : step ? (
            <p aria-live="polite" className="font-medium">
              <span style={{ color: colors[teamOnSide(game, step.side)] }}>
                {names[teamOnSide(game, step.side)]}
              </span>{' '}
              to {step.kind} ({step.kind} {step.slot}) · step {stepIndex + 1} of {DRAFT_ORDER.length}
            </p>
          ) : (
            <p aria-live="polite" className="font-medium">Draft complete. Who won Game {series.currentGame + 1}?</p>
          )}

          <div className="ml-auto flex flex-wrap gap-2">
            {isLatest && step?.kind === 'ban' && (
              <button onClick={() => s.choose(NO_BAN)} className={btn}>
                Skip ban
              </button>
            )}
            {isLatest && stepIndex === 0 && (
              <button onClick={s.swapSides} className={btn}>
                Swap sides
              </button>
            )}
            {isLatest && stepIndex !== 0 && (
              <button onClick={s.undo} className={btn}>
                Undo
              </button>
            )}
            {isLatest &&
              draftDone &&
              (['A', 'B'] as TeamKey[]).map((t) => (
                <button
                  key={t}
                  onClick={() => s.setWinner(game.winner === t ? null : t)}
                  className={`rounded-md border px-3 py-1 text-sm ${
                    game.winner === t ? 'border-emerald-500 bg-emerald-500/15' : 'border-slate-600 hover:bg-slate-800'
                  }`}
                  style={{ color: colors[t] }}
                >
                  {names[t]} won
                </button>
              ))}
            {game.winner && !champWinner && (
              <button
                onClick={s.nextGame}
                className="rounded-md bg-amber-500 text-slate-950 font-semibold px-3 py-1 text-sm hover:bg-amber-400"
              >
                {isLatest ? 'Next game →' : 'Go forward →'}
              </button>
            )}
          </div>
        </div>

        {/* Board: blue | champions | red */}
        <div className="grid gap-4 lg:grid-cols-[16rem_1fr_16rem]">
          <TeamPanel
            side="blue"
            teamName={names[blue]}
            teamColor={colors[blue]}
            game={game}
            stepIndex={isLatest ? stepIndex : -1}
            teamStat={findTeam(stats, names[blue])}
            unavailable={unavailable}
          />
          <div className="space-y-3 min-w-0">
            {suggestions.length > 0 && step && (
              <Suggestions
                title={`Suggested ${step.kind === 'ban' ? 'bans' : 'picks'} for ${names[teamOnSide(game, step.side)]}`}
                suggestions={suggestions}
                onChoose={s.choose}
              />
            )}
            <ChampionGrid key={series.currentGame}
              unavailable={unavailable}
              teamNames={names}
              disabled={!isLatest || draftDone}
              onChoose={s.choose}
              stats={stats}
            />
          </div>
          <TeamPanel
            side="red"
            teamName={names[red]}
            teamColor={colors[red]}
            game={game}
            stepIndex={isLatest ? stepIndex : -1}
            teamStat={findTeam(stats, names[red])}
            unavailable={unavailable}
          />
        </div>

        {/* Completed games */}
        <section className="rounded-lg border border-slate-800 p-4">
          <h2 className="font-semibold mb-3">Series so far</h2>
          {series.games.every((finishedGame) => !finishedGame.winner) ? (
            <p className="text-sm text-slate-400">No finished games yet.</p>
          ) : (
            <ol className="space-y-3">
              {series.games.map((finishedGame, gameIndex) => {
                if (!finishedGame.winner) return null
                return (
                  <li key={gameIndex} className="rounded-lg border border-slate-800 bg-slate-900/50 p-3">
                    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-semibold">Game {gameIndex + 1}</span>
                      <span>
                        Winner: <span style={{ color: colors[finishedGame.winner] }}>{names[finishedGame.winner]}</span>
                      </span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(['A', 'B'] as TeamKey[]).map((team) => {
                        const teamSteps = DRAFT_ORDER.map((draftStep, i) => ({ ...draftStep, i })).filter(
                          (draftStep) => teamOnSide(finishedGame, draftStep.side) === team,
                        )
                        const picks = teamSteps
                          .filter((draftStep) => draftStep.kind === 'pick')
                          .map((draftStep) => finishedGame.actions[draftStep.i])
                          .filter((champion): champion is string => Boolean(champion) && champion !== NO_BAN)
                        const bans = teamSteps
                          .filter((draftStep) => draftStep.kind === 'ban')
                          .map((draftStep) => finishedGame.actions[draftStep.i])
                          .filter((champion): champion is string => Boolean(champion) && champion !== NO_BAN)

                        return (
                          <div key={team} className="min-w-0">
                            <p className="mb-1 truncate text-sm font-medium" style={{ color: colors[team] }}>
                              {names[team]}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {picks.map((champion, i) => (
                                <img
                                  key={`${champion}-${i}`}
                                  src={`https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${championImage(champion)}.png`}
                                  alt={champion}
                                  title={champion}
                                  loading="lazy"
                                  className="size-9 rounded border-2 object-cover"
                                  style={{ borderColor: colors[team] }}
                                />
                              ))}
                            </div>
                            {bans.length > 0 && (
                              <div className="mt-2 flex items-center gap-1.5">
                                <span className="text-xs text-slate-400">Bans</span>
                                {bans.map((champion, i) => (
                                  <img
                                    key={`${champion}-${i}`}
                                    src={`https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${championImage(champion)}.png`}
                                    alt={champion}
                                    title={`Ban: ${champion}`}
                                    loading="lazy"
                                    className="size-5 rounded object-cover opacity-40 grayscale"
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        {stats && <div id="comfort"><ComfortTracker series={series} stats={stats} /></div>}

        {/* Fearless pool */}
        <section id="locks" className="rounded-lg border border-slate-800 p-4">
          <h2 className="font-semibold mb-2">🔒 Locked by Fearless ({fearlessPool.length})</h2>
          {fearlessPool.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nothing yet. Champions picked in this game get locked from the next game on.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1.5 text-sm">
              {fearlessPool.map(([c, u]) => (
                <li key={c} className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                  {c} <span className="text-slate-400">G{u.reason === 'fearless' ? u.game + ' · ' + names[u.team] : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <footer className="mx-auto max-w-7xl px-4 pb-4 text-xs text-slate-400 md:px-6">
        Fearless Draft isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
      </footer>
    </main>
  )
}

export default App
