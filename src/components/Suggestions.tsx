import type { Suggestion } from '../draft/suggest'

interface Props {
  title: string
  suggestions: Suggestion[]
  onChoose: (champion: string) => void
}

/** A short row of suggested champions. Click one to choose it. Each explains why it's suggested. */
export function Suggestions({ title, suggestions, onChoose }: Props) {
  if (suggestions.length === 0) return null
  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 space-y-2">
      <p className="text-sm font-medium text-amber-200">💡 {title}</p>
      <ul className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
        {suggestions.map((s, i) => (
          <li key={s.champion}>
            <button
              type="button"
              onClick={() => onChoose(s.champion)}
              className="w-full h-full text-left rounded-md border border-slate-700 bg-slate-900 px-3 py-2 hover:border-amber-400"
            >
              <span className="font-semibold">
                {i + 1}. {s.champion}
              </span>
              {s.reasons.map((r) => (
                <span key={r} className="block text-xs text-slate-400">
                  {r}
                </span>
              ))}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
