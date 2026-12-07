import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import Modal from '../../components/ui/Modal'
import { changeUserRole, createUser, getAdminUsers, setUserAccess } from '../../api/admin'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import { formatDate } from '../../utils/format'

const inputCls = 'w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

const FILTERS = [
  { key: 'all', label: 'Tous', match: () => true },
  { key: 'learners', label: 'Apprenants', match: u => u.role === 'ROLE_USER' && !u.revokedAt },
  { key: 'teachers', label: 'Professeurs', match: u => u.role === 'ROLE_PROFESSEUR' && !u.revokedAt },
  { key: 'revoked', label: 'Accès révoqué', match: u => Boolean(u.revokedAt) },
]

const initials = u => `${u.prenom?.charAt(0) || ''}${u.nom?.charAt(0) || ''}`.toUpperCase() || '?'

/** Utilisateurs : recherche, filtres, ajout d'un compte, changement de rôle, révocation / rétablissement de l'accès. */
export default function AdminUtilisateurs() {
  const me = useAuthStore(s => s.user)
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [notice, setNotice] = useState(null) // { tone: 'success' | 'error', text }
  const [adding, setAdding] = useState(false)
  const [revoking, setRevoking] = useState(null) // utilisateur à confirmer
  const [busyId, setBusyId] = useState(null)

  const load = () => getAdminUsers().then(setUsers).catch(err => setError(getErrorMessage(err, 'Impossible de charger les utilisateurs.')))
  useEffect(() => { load() }, [])

  useEffect(() => {
    if (!notice) return undefined
    const t = setTimeout(() => setNotice(null), 7000)
    return () => clearTimeout(t)
  }, [notice])

  const replace = updated => setUsers(list => list.map(x => (x.id === updated.id ? updated : x)))

  const setRole = async (u, role) => {
    setBusyId(u.id)
    try {
      replace(await changeUserRole(u.id, role))
      setNotice({ tone: 'success', text: role === 'ROLE_PROFESSEUR'
        ? `${u.nomComplet} est maintenant professeur. Affectez-lui ses formations dans « Professeurs ».`
        : `${u.nomComplet} est maintenant apprenant.` })
    } catch (err) {
      setNotice({ tone: 'error', text: getErrorMessage(err, 'Le changement de rôle a échoué.') })
    } finally {
      setBusyId(null)
    }
  }

  const setAccess = async (u, revoked) => {
    setBusyId(u.id)
    try {
      replace(await setUserAccess(u.id, revoked))
      setNotice({ tone: 'success', text: revoked
        ? `L'accès de ${u.nomComplet} est révoqué. Vous pouvez le rétablir à tout moment.`
        : `L'accès de ${u.nomComplet} est rétabli : cette personne peut de nouveau se connecter.` })
      setRevoking(null)
    } catch (err) {
      setNotice({ tone: 'error', text: getErrorMessage(err, "La modification de l'accès a échoué.") })
      setRevoking(null)
    } finally {
      setBusyId(null)
    }
  }

  const closeAdd = useCallback(() => setAdding(false), [])
  const closeRevoke = useCallback(() => setRevoking(null), [])

  const term = q.trim().toLowerCase()
  const active = FILTERS.find(f => f.key === filter)
  const shown = (users || []).filter(u => active.match(u) && (!term ||
    [u.nomComplet, u.email, u.telephone].some(v => v?.toLowerCase().includes(term))))
  const count = f => (users || []).filter(f.match).length

  const actions = { me, busyId, onRole: setRole, onRevoke: setRevoking, onRestore: u => setAccess(u, false) }

  return (
    <AdminLayout title="Utilisateurs" subtitle={users ? `${users.length} compte${users.length > 1 ? 's' : ''}` : ''}>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true">⌕</span>
          <input value={q} onChange={e => setQ(e.target.value)} type="search" aria-label="Rechercher un utilisateur"
            placeholder="Rechercher un nom, un email, un téléphone…"
            className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white" />
        </div>
        <button type="button" onClick={() => setAdding(true)}
          className="sm:ml-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-sm">
          <span aria-hidden="true" className="text-lg leading-none">+</span> Ajouter un utilisateur
        </button>
      </div>

      {users && (
        <div role="tablist" aria-label="Filtrer par statut" className="flex gap-2 overflow-x-auto pb-1 -mb-2">
          {FILTERS.map(f => (
            <button key={f.key} type="button" role="tab" aria-selected={filter === f.key} onClick={() => setFilter(f.key)}
              className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                filter === f.key ? 'bg-[#0d2045] border-[#0d2045] text-white' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {f.label}
              <span className={`text-xs rounded-full px-1.5 ${filter === f.key ? 'bg-white/20' : 'bg-gray-100 text-gray-500'}`}>{count(f)}</span>
            </button>
          ))}
        </div>
      )}

      {notice && (
        <p role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`text-sm px-4 py-3 rounded-xl border flex items-start justify-between gap-3 ${
            notice.tone === 'error' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-green-50 border-green-200 text-green-800'}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Masquer le message" className="opacity-60 hover:opacity-100">×</button>
        </p>
      )}

      <LoadState loading={users === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {users && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
          {/* Ordinateur : tableau */}
          <table className="hidden md:table w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Utilisateur</th>
                <th className="px-4 py-3 font-semibold">Rôle</th>
                <th className="px-4 py-3 font-semibold">Inscrit le</th>
                <th className="px-4 py-3 font-semibold text-right">Formations</th>
                <th className="px-4 py-3 font-semibold text-right">Paiements validés</th>
                <th className="px-4 py-3 font-semibold text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map(u => (
                <tr key={u.id} data-user-id={u.id} className={u.revokedAt ? 'bg-gray-50/70' : 'hover:bg-gray-50/50'}>
                  <td className="px-4 py-3"><Identity u={u} /></td>
                  <td className="px-4 py-3"><RoleCell u={u} {...actions} /></td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right text-gray-900 tabular-nums">{u.formationsSuivies}</td>
                  <td className="px-4 py-3 text-right text-gray-900 tabular-nums">{u.paiementsValides}</td>
                  <td className="px-4 py-3 text-right"><AccessButton u={u} {...actions} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Téléphone : cartes */}
          <ul className="md:hidden divide-y divide-gray-100">
            {shown.map(u => (
              <li key={u.id} data-user-id={u.id} className={`p-4 space-y-3 ${u.revokedAt ? 'bg-gray-50/70' : ''}`}>
                <Identity u={u} />
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <RoleCell u={u} {...actions} />
                  <span className="text-xs text-gray-500">
                    {u.formationsSuivies} formation{u.formationsSuivies > 1 ? 's' : ''} · {u.paiementsValides} paiement{u.paiementsValides > 1 ? 's' : ''}
                  </span>
                </div>
                <AccessButton u={u} {...actions} block />
              </li>
            ))}
          </ul>

          {shown.length === 0 && (
            <div className="px-4 py-12 text-center">
              <p className="text-gray-900 font-medium">Aucun utilisateur ne correspond.</p>
              <p className="text-sm text-gray-500 mt-1">
                {term || filter !== 'all' ? 'Essayez une autre recherche ou un autre filtre.' : 'Ajoutez le premier compte avec le bouton ci-dessus.'}
              </p>
            </div>
          )}
        </div>
      )}

      {adding && (
        <AddUserModal onClose={closeAdd}
          onCreated={user => { setUsers(list => [user, ...list]); setFilter('all') }} />
      )}

      {revoking && (
        <Modal title={`Révoquer l'accès de ${revoking.nomComplet} ?`} onClose={closeRevoke} size="sm">
          <ul className="text-sm text-gray-700 space-y-2 mb-6">
            <li className="flex gap-2"><span aria-hidden="true">•</span>Cette personne ne pourra plus se connecter. Si elle est connectée, elle sera déconnectée tout de suite.</li>
            <li className="flex gap-2"><span aria-hidden="true">•</span>Ses inscriptions, sa progression et ses paiements sont conservés.</li>
            <li className="flex gap-2"><span aria-hidden="true">•</span>Vous pourrez rétablir son accès à tout moment depuis le filtre « Accès révoqué ».</li>
          </ul>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={closeRevoke} className="px-4 py-2.5 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50">
              Annuler
            </button>
            <button type="button" onClick={() => setAccess(revoking, true)} disabled={busyId === revoking.id}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl disabled:opacity-60">
              {busyId === revoking.id ? 'Révocation…' : "Révoquer l'accès"}
            </button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  )
}

function Identity({ u }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-xs font-bold ${
        u.revokedAt ? 'bg-gray-200 text-gray-500' : 'bg-blue-100 text-blue-700'}`} aria-hidden="true">
        {initials(u)}
      </div>
      <div className="min-w-0">
        <p className={`font-medium truncate ${u.revokedAt ? 'text-gray-500' : 'text-gray-900'}`}>
          {u.nomComplet}
        </p>
        <p className="text-xs text-gray-500 truncate">{u.email}{u.telephone ? ` · ${u.telephone}` : ''}</p>
        {(u.revokedAt || u.mustChangePassword || u.google) && (
          <div className="flex flex-wrap gap-1.5 mt-1">
            {u.revokedAt && <Badge cls="bg-red-50 text-red-700 ring-red-200">Accès révoqué le {formatDate(u.revokedAt)}</Badge>}
            {!u.revokedAt && u.mustChangePassword && <Badge cls="bg-amber-50 text-amber-800 ring-amber-200">Pas encore connecté</Badge>}
            {u.google && <Badge cls="bg-gray-50 text-gray-600 ring-gray-200">Google</Badge>}
          </div>
        )}
      </div>
    </div>
  )
}

function Badge({ cls, children }) {
  return <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ring-1 ring-inset ${cls}`}>{children}</span>
}

function RoleCell({ u, busyId, onRole }) {
  if (u.role === 'ROLE_ADMIN') {
    return <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[#0d2045] text-white">Admin</span>
  }
  return (
    <select value={u.role} onChange={e => onRole(u, e.target.value)} disabled={busyId === u.id || Boolean(u.revokedAt)}
      aria-label={`Rôle de ${u.nomComplet}`}
      className={`text-xs font-semibold pl-2.5 pr-7 py-1 rounded-full border-0 outline-none cursor-pointer focus:ring-2 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60 ${
        u.role === 'ROLE_PROFESSEUR' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-700'}`}>
      <option value="ROLE_USER">Apprenant</option>
      <option value="ROLE_PROFESSEUR">Professeur</option>
    </select>
  )
}

function AccessButton({ u, me, busyId, onRevoke, onRestore, block }) {
  if (u.role === 'ROLE_ADMIN' || u.id === me?.id) return null
  const base = `${block ? 'w-full' : ''} px-3 py-1.5 text-xs font-semibold rounded-lg border disabled:opacity-60 whitespace-nowrap`
  return u.revokedAt ? (
    <button type="button" onClick={() => onRestore(u)} disabled={busyId === u.id}
      className={`${base} border-blue-200 text-blue-700 bg-white hover:bg-blue-50`}>
      {busyId === u.id ? 'Rétablissement…' : "Rétablir l'accès"}
    </button>
  ) : (
    <button type="button" onClick={() => onRevoke(u)} disabled={busyId === u.id}
      className={`${base} border-gray-200 text-gray-600 bg-white hover:border-red-200 hover:text-red-700 hover:bg-red-50`}>
      Révoquer
    </button>
  )
}

const EMPTY = { prenom: '', nom: '', email: '', telephone: '', role: 'ROLE_USER' }

/** Ajout en deux temps : le formulaire, puis les identifiants à transmettre (affichés une seule fois). */
function AddUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [created, setCreated] = useState(null)
  const [copied, setCopied] = useState(false)

  const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    setError('')
    setFieldErrors({})
    try {
      const res = await createUser({
        prenom: form.prenom.trim(), nom: form.nom.trim(), email: form.email.trim(),
        telephone: form.telephone.trim() || null, role: form.role,
      })
      onCreated(res.user)
      setCreated(res)
    } catch (err) {
      const fields = getFieldErrors(err)
      setFieldErrors(fields)
      if (Object.keys(fields).length === 0) setError(getErrorMessage(err, 'La création du compte a échoué.'))
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`Email : ${created.user.email}\nMot de passe provisoire : ${created.temporaryPassword}\nConnexion : ${window.location.origin}/login`)
      setCopied(true)
    } catch { /* copie refusée par le navigateur : l'admin recopie à la main */ }
  }

  const again = () => { setCreated(null); setForm(EMPTY); setCopied(false) }

  if (created) {
    const teacher = created.user.role === 'ROLE_PROFESSEUR'
    return (
      <Modal title="Compte créé" onClose={onClose}>
        <div className="space-y-4">
          <p className="text-sm text-gray-700">
            <strong>{created.user.nomComplet}</strong> a reçu ses identifiants par email. Ils ne seront plus affichés ensuite :
            transmettez-les si l'email n'arrive pas.
          </p>
          <dl className="bg-gray-50 rounded-xl p-4 text-sm space-y-2">
            <div className="flex flex-col sm:flex-row sm:gap-2"><dt className="text-gray-500 sm:w-44">Email</dt><dd className="font-medium text-gray-900 break-all">{created.user.email}</dd></div>
            <div className="flex flex-col sm:flex-row sm:gap-2"><dt className="text-gray-500 sm:w-44">Mot de passe provisoire</dt><dd className="font-mono font-semibold text-gray-900 tracking-wide" data-temp-password>{created.temporaryPassword}</dd></div>
          </dl>
          <p className="text-xs text-gray-500">Le nouveau compte choisira son propre mot de passe à la première connexion.</p>
          {teacher && (
            <p className="text-sm bg-amber-50 text-amber-900 rounded-lg px-3 py-2">
              Pensez à lui affecter ses formations dans <Link to="/admin/professeurs" className="font-semibold underline">Professeurs</Link>.
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <button type="button" onClick={copy} className="px-4 py-2.5 text-sm font-semibold text-blue-700 border border-blue-200 rounded-xl hover:bg-blue-50">
              {copied ? '✓ Copié' : 'Copier les identifiants'}
            </button>
            <button type="button" onClick={again} className="px-4 py-2.5 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50">
              Ajouter un autre compte
            </button>
            <button type="button" onClick={onClose} className="sm:ml-auto px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl">
              Terminer
            </button>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Ajouter un utilisateur" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        <fieldset>
          <legend className="text-sm font-medium text-gray-700 mb-2">Type de compte</legend>
          <div className="grid grid-cols-2 gap-2">
            {[['ROLE_USER', 'Apprenant', 'Suit les formations'], ['ROLE_PROFESSEUR', 'Professeur', 'Anime les séances']].map(([value, label, hint]) => (
              <label key={value} className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                form.role === value ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100' : 'border-gray-200 hover:bg-gray-50'}`}>
                <input type="radio" name="role" value={value} checked={form.role === value} onChange={change} className="sr-only" />
                <span className="block text-sm font-semibold text-gray-900">{label}</span>
                <span className="block text-xs text-gray-500">{hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Prénom" error={fieldErrors.prenom}>
            <input name="prenom" value={form.prenom} onChange={change} required maxLength={100} autoComplete="off" className={inputCls} />
          </Field>
          <Field label="Nom" error={fieldErrors.nom}>
            <input name="nom" value={form.nom} onChange={change} required maxLength={100} autoComplete="off" className={inputCls} />
          </Field>
        </div>
        <Field label="Email" error={fieldErrors.email}>
          <input name="email" type="email" value={form.email} onChange={change} required autoComplete="off" className={inputCls} />
        </Field>
        <Field label="Téléphone" hint="facultatif" error={fieldErrors.telephone}>
          <input name="telephone" type="tel" value={form.telephone} onChange={change} maxLength={30} autoComplete="off" className={inputCls} />
        </Field>

        <p className="text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
          Un mot de passe provisoire est créé et envoyé par email. Il sera remplacé à la première connexion.
        </p>

        {error && <p role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm font-semibold text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50">
            Annuler
          </button>
          <button type="submit" disabled={busy} className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl disabled:opacity-60">
            {busy ? 'Création…' : 'Créer le compte'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

function Field({ label, hint, error, children }) {
  return (
    <label className="block text-sm text-gray-700">
      <span className="font-medium">{label}</span>{hint && <span className="text-gray-400"> ({hint})</span>}
      <div className="mt-1">{children}</div>
      {error && <span className="block text-xs text-red-600 mt-1">{error}</span>}
    </label>
  )
}
