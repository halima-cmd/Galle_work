import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import TeacherLayout from '../../components/admin/TeacherLayout'
import LoadState from '../../components/apprenant/LoadState'
import JoinSessionButton from '../../components/classroom/JoinSessionButton'
import DocumentList from '../../components/classroom/DocumentList'
import { cancelSession, deleteDocument, getTeacherFormation, scheduleSession, uploadDocument } from '../../api/teacher'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { formatDateTime } from '../../utils/format'

const DURATIONS = [30, 45, 60, 90, 120, 150, 180, 240]
const STATUS = {
  UPCOMING: { label: 'À venir', cls: 'bg-blue-100 text-blue-700' },
  OPEN: { label: 'En cours', cls: 'bg-red-100 text-red-700' },
  ENDED: { label: 'Terminée', cls: 'bg-gray-100 text-gray-600' },
}

const pad = n => String(n).padStart(2, '0')
/** Date -> 'AAAA-MM-JJ' (heure locale), valeur d'un <input type="date">. */
const toDateInput = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** Date -> 'HH:MM' (heure locale). */
const toTimeValue = d => `${pad(d.getHours())}:${pad(d.getMinutes())}`
/** Heures proposées : toute la journée, par quarts d'heure. */
const TIMES = Array.from({ length: 96 }, (_, i) => `${pad(Math.floor(i / 4))}:${pad((i % 4) * 15)}`)

/** Ouvre le calendrier / la liste du navigateur au clic (sinon il faut viser la petite icône). */
const openPicker = e => {
  try { e.currentTarget.showPicker?.() } catch { /* navigateur sans showPicker : saisie classique */ }
}

export default function ProfesseurFormation() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() =>
    getTeacherFormation(id)
      .then(setData)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger la formation.'))), [id])
  useEffect(() => { load() }, [load])

  const replaceModule = m => setData(d => ({ ...d, modules: d.modules.map(x => (x.code === m.code ? m : x)) }))

  return (
    <TeacherLayout title={data?.title || 'Formation'} subtitle="Chaque module est une étape : une séance en visio et ses supports PDF">
      <Link to="/professeur" className="text-sm text-blue-600 hover:underline">← Mes formations</Link>
      <LoadState loading={data === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {data && (
        <>
          <section className="space-y-4">
            {data.modules.length === 0 && (
              <p className="bg-white border border-gray-100 rounded-2xl p-6 text-sm text-gray-500">
                Cette formation n'a pas encore de module. L'administrateur doit en créer dans l'éditeur de formation.
              </p>
            )}
            {data.modules.map(m => (
              <ModuleCard key={m.code} formationId={data.id} module={m} onChange={replaceModule} />
            ))}
          </section>

          <section className="bg-white rounded-2xl border border-gray-100 p-5">
            <h2 className="font-bold text-gray-900 mb-1">Inscrits ({data.participants.length})</h2>
            <p className="text-xs text-gray-500 mb-4">Apprenants ayant commencé la formation ou dont le paiement est validé : ils peuvent rejoindre vos séances.</p>
            {data.participants.length === 0 ? (
              <p className="text-sm text-gray-400">Aucun inscrit pour le moment.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-gray-500">
                    <tr><th className="py-2 pr-4">Nom</th><th className="py-2 pr-4">Contact</th><th className="py-2 text-right">Progression</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.participants.map(p => (
                      <tr key={p.id}>
                        <td className="py-2 pr-4 font-medium text-gray-900">{p.nomComplet}</td>
                        <td className="py-2 pr-4 text-gray-600">{p.email}{p.telephone ? ` · ${p.telephone}` : ''}</td>
                        <td className="py-2 text-right text-gray-900">{p.progress === null ? <span className="text-gray-400">pas commencé</span> : `${p.progress} %`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </TeacherLayout>
  )
}

function ModuleCard({ formationId, module: m, onChange }) {
  const s = m.session
  const [editing, setEditing] = useState(false)

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" data-module-code={m.code}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs font-bold uppercase text-gray-400">Étape {m.index + 1}</p>
          <h2 className="font-bold text-gray-900">{m.title}</h2>
        </div>
        {s && <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${STATUS[s.status].cls}`}>{STATUS[s.status].label}</span>}
      </div>

      {/* Séance en visio */}
      <div className="rounded-xl bg-gray-50 p-4">
        <p className="text-sm font-semibold text-gray-900 mb-2">Séance en visioconférence</p>
        {s && !editing ? (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-gray-700">
              {formatDateTime(s.startsAt)} · {s.durationMinutes} min
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <JoinSessionButton asTeacher size="sm" formationId={formationId} moduleCode={m.code} session={s} />
              {s.status !== 'ENDED' && (
                <button type="button" onClick={() => setEditing(true)} className="px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-200 bg-white rounded-xl hover:bg-gray-50">
                  Modifier
                </button>
              )}
              {s.status === 'ENDED' && (
                <button type="button" onClick={() => setEditing(true)} className="px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-200 bg-white rounded-xl hover:bg-gray-50">
                  Replanifier
                </button>
              )}
            </div>
          </div>
        ) : (
          <ScheduleForm formationId={formationId} module={m} onSaved={x => { onChange(x); setEditing(false) }}
            onCancel={s ? () => setEditing(false) : null} />
        )}
        {s?.status === 'UPCOMING' && !editing && (
          <p className="text-xs text-gray-500 mt-2">Vous pourrez ouvrir la salle 1 h avant ; les apprenants pourront entrer 15 min avant le début.</p>
        )}
      </div>

      {/* Documents */}
      <div>
        <p className="text-sm font-semibold text-gray-900 mb-2">Supports PDF</p>
        <DocumentList documents={m.documents} empty="Aucun PDF pour cette étape."
          onDelete={async d => {
            try {
              await deleteDocument(d.id)
              onChange({ ...m, documents: m.documents.filter(x => x.id !== d.id) })
              return ''
            } catch (err) {
              return getErrorMessage(err, 'La suppression a échoué.')
            }
          }} />
        <UploadForm formationId={formationId} module={m} onUploaded={doc => onChange({ ...m, documents: [...m.documents, doc] })} />
      </div>
    </div>
  )
}

function ScheduleForm({ formationId, module: m, onSaved, onCancel }) {
  const [date, setDate] = useState(m.session ? toDateInput(new Date(m.session.startsAt)) : '')
  const [time, setTime] = useState(m.session ? toTimeValue(new Date(m.session.startsAt)) : '18:00')
  // Heure d'une séance existante hors quart d'heure : on la garde dans la liste
  const times = TIMES.includes(time) ? TIMES : [...TIMES, time].sort()
  const [duration, setDuration] = useState(m.session?.durationMinutes || 90)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)

  const save = async e => {
    e.preventDefault()
    if (!date) { setError('Choisissez la date de la séance.'); return }
    if (!time) { setError("Choisissez l'heure de début."); return }
    const start = new Date(`${date}T${time}`) // heure locale du professeur
    if (Number.isNaN(start.getTime())) { setError('Date invalide.'); return }
    if (start.getTime() + Number(duration) * 60000 <= Date.now()) {
      setError('Cette date est déjà passée : choisissez une date et une heure à venir.'); return
    }
    setBusy(true)
    setError('')
    try {
      onSaved(await scheduleSession(formationId, m.code, start.toISOString(), Number(duration)))
    } catch (err) {
      const fields = Object.values(getFieldErrors(err))
      setError(fields[0] || getErrorMessage(err, "L'enregistrement a échoué."))
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    setError('')
    try {
      // Le formulaire reste affiché après l'annulation (l'étape n'a plus de séance) : on le débloque.
      onSaved(await cancelSession(formationId, m.code))
      setConfirmCancel(false)
    } catch (err) {
      setError(getErrorMessage(err, "L'annulation a échoué."))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} noValidate className="space-y-2">
      <div className="flex gap-2 flex-wrap items-end">
        <label className="text-xs text-gray-600">
          Date
          <input type="date" value={date} onChange={e => setDate(e.target.value)} onClick={openPicker} required
            min={toDateInput(new Date())}
            aria-label={`Date de la séance, étape ${m.index + 1}`}
            className="block mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500 cursor-pointer" />
        </label>
        <label className="text-xs text-gray-600">
          Heure de début
          <select value={time} onChange={e => setTime(e.target.value)} aria-label={`Heure de début de la séance, étape ${m.index + 1}`}
            className="block mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500 cursor-pointer">
            {times.map(t => <option key={t} value={t}>{t.replace(':', ' h ')}</option>)}
          </select>
        </label>
        <label className="text-xs text-gray-600">
          Durée
          <select value={duration} onChange={e => setDuration(e.target.value)} aria-label={`Durée de la séance, étape ${m.index + 1}`}
            className="block mt-1 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500">
            {DURATIONS.map(d => <option key={d} value={d}>{d < 60 ? `${d} min` : `${Math.floor(d / 60)} h${d % 60 ? ` ${d % 60}` : ''}`}</option>)}
          </select>
        </label>
        <button type="submit" disabled={busy} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60">
          {busy ? '…' : m.session ? 'Enregistrer' : 'Planifier la séance'}
        </button>
        {onCancel && <button type="button" onClick={onCancel} className="px-3 py-2 text-sm text-gray-600 hover:underline">Fermer</button>}
      </div>
      {m.session && (confirmCancel ? (
        <p className="text-xs text-red-700">
          Annuler cette séance ? <button type="button" onClick={remove} className="font-semibold underline">Oui, annuler</button>{' '}
          <button type="button" onClick={() => setConfirmCancel(false)} className="text-gray-500 underline">Non</button>
        </p>
      ) : (
        <button type="button" onClick={() => setConfirmCancel(true)} className="text-xs text-red-600 hover:underline">Annuler la séance</button>
      ))}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </form>
  )
}

function UploadForm({ formationId, module: m, onUploaded }) {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const pick = e => {
    const f = e.target.files?.[0] || null
    setError('')
    setNotice('')
    if (f && f.type && f.type !== 'application/pdf') { setError('Choisissez un fichier PDF.'); return }
    if (f && f.size > 20 * 1024 * 1024) { setError('Fichier trop volumineux (20 Mo maximum).'); return }
    setFile(f)
    setTitle(f ? f.name.replace(/\.pdf$/i, '') : '')
  }

  const upload = async e => {
    e.preventDefault()
    if (!file) return
    setError('')
    setProgress(0)
    try {
      const doc = await uploadDocument(formationId, m.code, file, title.trim(), setProgress)
      onUploaded(doc)
      setNotice(`« ${doc.title} » est disponible pour les apprenants.`)
      setFile(null)
      setTitle('')
      if (inputRef.current) inputRef.current.value = ''
    } catch (err) {
      setError(getErrorMessage(err, "L'envoi a échoué."))
    } finally {
      setProgress(null)
    }
  }

  return (
    <form onSubmit={upload} className="mt-3 flex gap-2 flex-wrap items-center">
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" onChange={pick}
        aria-label={`Fichier PDF, étape ${m.index + 1}`} className="text-sm text-gray-600 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 file:font-semibold" />
      {file && (
        <>
          <input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} placeholder="Titre du document"
            aria-label={`Titre du document, étape ${m.index + 1}`}
            className="flex-1 min-w-48 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500" />
          <button type="submit" disabled={progress !== null} className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60">
            {progress !== null ? `Envoi… ${progress} %` : 'Ajouter le PDF'}
          </button>
        </>
      )}
      {error && <p role="alert" className="w-full text-xs text-red-600">{error}</p>}
      {notice && <p role="status" className="w-full text-xs text-green-700">{notice}</p>}
    </form>
  )
}
