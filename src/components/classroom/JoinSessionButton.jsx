import { useState } from 'react'
import { joinSession } from '../../utils/classroom'
import { formatShortDateTime } from '../../utils/format'

/**
 * Bouton « Rejoindre la séance » d'un module.
 * status (du back ou calculé) : OPEN -> bouton actif ; UPCOMING -> date d'ouverture ; ENDED -> terminée.
 */
export default function JoinSessionButton({ formationId, moduleCode, session, asTeacher = false, size = 'md', className = '' }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (!session) return null

  const join = async () => {
    setBusy(true)
    setError(await joinSession(formationId, moduleCode, asTeacher))
    setBusy(false)
  }

  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-5 py-2.5 text-sm'
  const status = session.status
  const teacherCanOpen = asTeacher && status !== 'ENDED'

  return (
    <div className={className}>
      {status === 'OPEN' || teacherCanOpen ? (
        <button type="button" onClick={join} disabled={busy}
          className={`${pad} inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl disabled:opacity-60`}>
          {status === 'OPEN' && <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />}
          {busy ? 'Ouverture…' : asTeacher ? (status === 'OPEN' ? 'Démarrer la séance' : 'Ouvrir la salle') : 'Rejoindre la séance'}
        </button>
      ) : status === 'UPCOMING' ? (
        <span className={`${pad} inline-flex items-center gap-2 bg-gray-100 text-gray-500 font-semibold rounded-xl cursor-not-allowed`}
          title="La salle ouvre 15 minutes avant le début">
          Ouvre le {formatShortDateTime(session.joinOpensAt)}
        </span>
      ) : (
        <span className={`${pad} inline-flex items-center bg-gray-100 text-gray-500 font-semibold rounded-xl`}>Séance terminée</span>
      )}
      {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}
