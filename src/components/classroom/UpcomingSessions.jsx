import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import JoinSessionButton from './JoinSessionButton'
import { getMySessions } from '../../api/classroom'
import { formatDateTime } from '../../utils/format'
import { liveLabel } from '../../utils/classroom'

/** Prochaines séances en visio des formations suivies (rafraîchi chaque minute pour ouvrir le bouton à l'heure). */
export default function UpcomingSessions({ limit = 5 }) {
  const [items, setItems] = useState(null)

  const load = useCallback(() => getMySessions().then(setItems).catch(() => setItems([])), [])
  useEffect(() => {
    load()
    const t = setInterval(load, 60_000)
    return () => clearInterval(t)
  }, [load])

  if (!items || items.length === 0) return null

  return (
    <section>
      <h2 className="font-bold text-gray-900 text-lg mb-4">Prochaines séances en direct</h2>
      <div className="space-y-3">
        {items.slice(0, limit).map(s => {
          const open = s.session.status === 'OPEN'
          return (
            <div key={`${s.formationId}-${s.moduleCode}`} data-session={s.moduleCode}
              className={`rounded-2xl border p-4 flex items-center gap-4 flex-wrap ${open ? 'bg-red-50 border-red-200' : 'bg-white border-gray-100'}`}>
              <div className="min-w-0 flex-1">
                {open && <p className="text-xs font-bold text-red-700 uppercase">{liveLabel(s.session.startsAt)}</p>}
                <p className="font-semibold text-gray-900">Étape {s.moduleIndex + 1} · {s.moduleTitle}</p>
                <p className="text-xs text-gray-500">
                  <Link to={`/learn/${s.formationId}`} className="hover:underline">{s.formationTitle}</Link>
                  {' · '}{formatDateTime(s.session.startsAt)} · {s.session.durationMinutes} min
                </p>
              </div>
              <JoinSessionButton formationId={s.formationId} moduleCode={s.moduleCode} session={s.session} size="sm" />
            </div>
          )
        })}
      </div>
    </section>
  )
}
