import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { createTeacher, getAdminFormations, getTeachers, resetTeacherPassword, setTeacherFormations } from '../../api/admin'
import { getErrorMessage, getFieldErrors } from '../../api/client'

const inputCls = 'w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
const EMPTY = { prenom: '', nom: '', email: '', telephone: '' }

/** Professeurs : création du compte, affectation aux formations, mot de passe provisoire. */
export default function AdminProfesseurs() {
  const [teachers, setTeachers] = useState(null)
  const [formations, setFormations] = useState([])
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)
  const [credentials, setCredentials] = useState(null)

  const load = () => Promise.all([getTeachers(), getAdminFormations()])
    .then(([t, f]) => { setTeachers(t); setFormations(f) })
    .catch(err => setError(getErrorMessage(err, 'Impossible de charger les professeurs.')))
  useEffect(() => { load() }, [])

  const replace = t => setTeachers(list => {
    const others = list.filter(x => x.id !== t.id)
    return [...others, t].sort((a, b) => a.nomComplet.localeCompare(b.nomComplet, 'fr'))
  })

  return (
    <AdminLayout title="Professeurs" subtitle="Créez les comptes professeur et affectez-les à leurs formations">
      {!creating && (
        <button type="button" onClick={() => { setCreating(true); setCredentials(null) }}
          className="self-start px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl">
          Nouveau professeur
        </button>
      )}

      {creating && (
        <CreateForm formations={formations} onCancel={() => setCreating(false)}
          onCreated={res => { replace(res.teacher); setCredentials(res); setCreating(false) }} />
      )}

      {credentials && <CredentialsCard data={credentials} onClose={() => setCredentials(null)} />}

      <LoadState loading={teachers === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {teachers && teachers.length === 0 && !creating && (
        <p className="bg-white border border-gray-100 rounded-2xl p-6 text-sm text-gray-500">
          Aucun professeur pour le moment. Créez le premier compte avec le bouton ci-dessus.
        </p>
      )}

      {teachers && teachers.length > 0 && (
        <div className="space-y-3">
          {teachers.map(t => (
            <TeacherCard key={t.id} teacher={t} formations={formations} onChange={replace}
              onReset={res => { replace(res.teacher); setCredentials(res) }} />
          ))}
        </div>
      )}
    </AdminLayout>
  )
}

function FormationPicker({ formations, selected, onToggle, name }) {
  if (formations.length === 0) return <p className="text-sm text-gray-500">Aucune formation. Créez-en une dans « Formations ».</p>
  return (
    <div className="grid sm:grid-cols-2 gap-2">
      {formations.map(f => (
        <label key={f.id} className={`flex items-start gap-2 p-2.5 rounded-lg border text-sm cursor-pointer
          ${selected.includes(f.id) ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-white hover:bg-gray-50'}`}>
          <input type="checkbox" checked={selected.includes(f.id)} onChange={() => onToggle(f.id)} name={name}
            className="mt-0.5 accent-blue-600" />
          <span className="text-gray-900">
            {f.title}
            {!f.published && <span className="ml-1.5 text-[10px] font-bold bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">Brouillon</span>}
          </span>
        </label>
      ))}
    </div>
  )
}

const toggle = (list, id) => (list.includes(id) ? list.filter(x => x !== id) : [...list, id])

function CreateForm({ formations, onCancel, onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      onCreated(await createTeacher({
        prenom: form.prenom.trim(), nom: form.nom.trim(), email: form.email.trim(),
        telephone: form.telephone.trim() || null, formationIds: selected,
      }))
    } catch (err) {
      setError(Object.values(getFieldErrors(err))[0] || getErrorMessage(err, 'La création du compte a échoué.'))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4" aria-label="Nouveau professeur">
      <h2 className="font-bold text-gray-900">Nouveau professeur</h2>
      <div className="grid sm:grid-cols-2 gap-3">
        <label className="text-sm text-gray-700">Prénom
          <input name="prenom" value={form.prenom} onChange={change} required maxLength={100} className={`${inputCls} mt-1`} />
        </label>
        <label className="text-sm text-gray-700">Nom
          <input name="nom" value={form.nom} onChange={change} required maxLength={100} className={`${inputCls} mt-1`} />
        </label>
        <label className="text-sm text-gray-700">Email
          <input name="email" type="email" value={form.email} onChange={change} required className={`${inputCls} mt-1`} />
        </label>
        <label className="text-sm text-gray-700">Téléphone (facultatif)
          <input name="telephone" type="tel" value={form.telephone} onChange={change} maxLength={30} className={`${inputCls} mt-1`} />
        </label>
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-900 mb-2">Formations à lui confier</p>
        <FormationPicker formations={formations} selected={selected} onToggle={id => setSelected(s => toggle(s, id))} name="create-formations" />
      </div>
      <p className="text-xs text-gray-500">
        Un mot de passe provisoire est créé et envoyé par email au professeur. Il le remplacera à sa première connexion,
        puis il pourra planifier les séances de ses formations.
      </p>
      {error && <p role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{error}</p>}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl disabled:opacity-60">
          {busy ? 'Création…' : 'Créer le compte'}
        </button>
        <button type="button" onClick={onCancel} className="px-4 py-2.5 text-sm text-gray-600 hover:underline">Annuler</button>
      </div>
    </form>
  )
}

/** Identifiants affichés une seule fois, à transmettre si l'email n'arrive pas. */
function CredentialsCard({ data, onClose }) {
  const [copied, setCopied] = useState(false)
  const { teacher, temporaryPassword } = data
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Email : ${teacher.email}\nMot de passe provisoire : ${temporaryPassword}\nConnexion : ${window.location.origin}/login`)
      setCopied(true)
    } catch { /* copie refusée par le navigateur : l'admin recopie à la main */ }
  }
  return (
    <div role="status" className="bg-green-50 border border-green-200 rounded-2xl p-5 space-y-3">
      <p className="font-semibold text-green-900">Accès de {teacher.nomComplet}</p>
      <p className="text-sm text-green-900">
        Ces identifiants ont été envoyés par email à {teacher.email}. Ils ne seront plus affichés ensuite :
        transmettez-les au professeur si l'email n'arrive pas.
      </p>
      <dl className="bg-white rounded-xl p-4 text-sm space-y-1">
        <div className="flex gap-2"><dt className="text-gray-500 w-44">Email</dt><dd className="font-medium text-gray-900">{teacher.email}</dd></div>
        <div className="flex gap-2"><dt className="text-gray-500 w-44">Mot de passe provisoire</dt><dd className="font-mono font-semibold text-gray-900" data-temp-password>{temporaryPassword}</dd></div>
      </dl>
      <div className="flex gap-3">
        <button type="button" onClick={copy} className="px-4 py-2 bg-white border border-green-300 text-green-800 text-sm font-semibold rounded-lg hover:bg-green-100">
          {copied ? 'Copié' : 'Copier les identifiants'}
        </button>
        <button type="button" onClick={onClose} className="px-3 py-2 text-sm text-green-800 hover:underline">Fermer</button>
      </div>
    </div>
  )
}

function TeacherCard({ teacher: t, formations, onChange, onReset }) {
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)

  const startEdit = () => { setSelected(t.formations.map(f => f.id)); setEditing(true); setError('') }

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      onChange(await setTeacherFormations(t.id, selected))
      setEditing(false)
    } catch (err) {
      setError(getErrorMessage(err, "L'enregistrement a échoué."))
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    setBusy(true)
    setError('')
    try {
      onReset(await resetTeacherPassword(t.id))
      setConfirmReset(false)
    } catch (err) {
      setError(getErrorMessage(err, 'La réinitialisation a échoué.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3" data-teacher-id={t.id}>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="font-semibold text-gray-900">
            {t.nomComplet}
            {t.mustChangePassword && (
              <span className="ml-2 text-[11px] font-semibold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Pas encore connecté</span>
            )}
          </p>
          <p className="text-sm text-gray-500">{t.email}{t.telephone ? ` · ${t.telephone}` : ''}</p>
        </div>
        {!editing && (
          <div className="flex gap-2 flex-wrap">
            <button type="button" onClick={startEdit} className="px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50">
              Modifier les formations
            </button>
            {!confirmReset && (
              <button type="button" onClick={() => setConfirmReset(true)} className="px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50">
                Nouveau mot de passe provisoire
              </button>
            )}
          </div>
        )}
      </div>

      {confirmReset && (
        <p className="text-sm text-gray-700 bg-amber-50 rounded-lg px-3 py-2">
          Son mot de passe actuel ne marchera plus et un nouveau lui sera envoyé par email.{' '}
          <button type="button" onClick={reset} disabled={busy} className="font-semibold text-amber-900 underline">Confirmer</button>{' '}
          <button type="button" onClick={() => setConfirmReset(false)} className="text-gray-500 underline">Annuler</button>
        </p>
      )}

      {editing ? (
        <div className="space-y-3">
          <FormationPicker formations={formations} selected={selected} onToggle={id => setSelected(s => toggle(s, id))} name={`formations-${t.id}`} />
          <div className="flex gap-3">
            <button type="button" onClick={save} disabled={busy} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60">
              {busy ? 'Enregistrement…' : 'Enregistrer'}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="px-3 py-2 text-sm text-gray-600 hover:underline">Annuler</button>
          </div>
        </div>
      ) : t.formations.length === 0 ? (
        <p className="text-sm text-amber-700">Aucune formation affectée : il ne pourra rien planifier.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {t.formations.map(f => (
            <span key={f.id} className="text-xs font-medium bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">{f.title}</span>
          ))}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
