import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { deleteFormation, getAdminFormations, setFormationPublished } from '../../api/admin'
import { getErrorMessage } from '../../api/client'
import { formatDate, priceLabel } from '../../utils/format'

const TYPE_LABEL = { METIER: 'Apprendre un métier', DECOUVERTE: 'Découvrir un sujet' }

export default function AdminFormations() {
  const location = useLocation()
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(location.state?.notice || '')
  const [query, setQuery] = useState('')

  const load = useCallback(() =>
    getAdminFormations()
      .then(setItems)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger les formations.'))), [])

  useEffect(() => { load() }, [load])

  const replace = f => setItems(list => list.map(x => (x.id === f.id ? { ...x, ...f } : x)))
  const remove = id => setItems(list => list.filter(x => x.id !== id))

  const q = query.trim().toLowerCase()
  const shown = (items || []).filter(f => !q || f.title.toLowerCase().includes(q) || (f.category || '').toLowerCase().includes(q))
  const published = (items || []).filter(f => f.published).length

  return (
    <AdminLayout title="Formations" subtitle="Créez et modifiez les formations, leurs modules et le contenu des leçons">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Rechercher une formation…"
          className="w-full sm:w-80 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 outline-none focus:border-blue-500" />
        <Link to="/admin/formations/nouvelle"
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl">
          + Nouvelle formation
        </Link>
      </div>

      {notice && <p role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">{notice}</p>}
      <LoadState loading={items === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {items && (
        <p className="text-sm text-gray-500">
          {items.length} formation{items.length > 1 ? 's' : ''} · {published} publiée{published > 1 ? 's' : ''} · {items.length - published} brouillon{items.length - published > 1 ? 's' : ''}
        </p>
      )}

      {items && shown.length === 0 && (
        <p className="bg-white border border-gray-100 rounded-2xl p-8 text-sm text-gray-500 text-center">
          {items.length === 0 ? 'Aucune formation. Créez la première !' : 'Aucune formation ne correspond à la recherche.'}
        </p>
      )}

      <div className="space-y-3">
        {shown.map(f => (
          <FormationRow key={f.id} f={f} onChange={replace} onDeleted={remove} onNotice={setNotice} />
        ))}
      </div>
    </AdminLayout>
  )
}

function FormationRow({ f, onChange, onDeleted, onNotice }) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const togglePublished = async () => {
    setBusy(true)
    setError('')
    try {
      const r = await setFormationPublished(f.id, !f.published)
      onChange({ id: r.id, published: r.published, updatedAt: r.updatedAt })
      onNotice(r.published ? `« ${f.title} » est publiée : elle apparaît dans le catalogue.` : `« ${f.title} » est dépubliée : elle n'apparaît plus dans le catalogue.`)
    } catch (err) {
      setError(getErrorMessage(err, "L'action a échoué."))
    } finally {
      setBusy(false)
    }
  }

  const doDelete = async () => {
    setBusy(true)
    setError('')
    try {
      await deleteFormation(f.id)
      onDeleted(f.id)
      onNotice(`« ${f.title} » a été supprimée.`)
    } catch (err) {
      setError(getErrorMessage(err, 'La suppression a échoué.'))
      setConfirmDelete(false)
      setBusy(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5" data-formation-id={f.id}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            {f.published
              ? <span className="bg-green-100 text-green-700 text-xs font-bold px-2.5 py-0.5 rounded-full">Publiée</span>
              : <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2.5 py-0.5 rounded-full">Brouillon</span>}
            <span className="text-xs text-gray-500">{TYPE_LABEL[f.type]}{f.category ? ` · ${f.category}` : ''}</span>
          </div>
          <p className="font-semibold text-gray-900">{f.title}</p>
          <p className="text-xs text-gray-500 mt-1">
            {f.modulesCount} module{f.modulesCount > 1 ? 's' : ''} · {f.lessonsCount} leçon{f.lessonsCount > 1 ? 's' : ''}
            {' · '}{f.enrollments} apprenant{f.enrollments > 1 ? 's' : ''} · modifiée le {formatDate(f.updatedAt)}
          </p>
          <p className={`text-xs mt-1 ${f.teachers?.length ? 'text-gray-600' : 'text-amber-600'}`}>
            {f.teachers?.length ? `Professeur${f.teachers.length > 1 ? 's' : ''} : ${f.teachers.join(', ')}` : 'Aucun professeur assigné'}
          </p>
        </div>
        <p className={`text-lg font-bold ${f.price ? 'text-gray-900' : 'text-green-600'}`}>{priceLabel(f)}</p>
      </div>

      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

      {confirmDelete ? (
        <div className="mt-4 bg-red-50 rounded-xl p-4">
          <p className="text-sm text-red-800">Supprimer définitivement « {f.title} » et tout son contenu ? Cette action est irréversible.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={doDelete} disabled={busy} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl disabled:opacity-60">
              {busy ? '…' : 'Oui, supprimer'}
            </button>
            <button onClick={() => setConfirmDelete(false)} disabled={busy} className="px-4 py-2 text-sm text-gray-600 hover:underline">Annuler</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex gap-2 flex-wrap">
          <Link to={`/admin/formations/${f.id}`} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl">
            Modifier
          </Link>
          <button onClick={togglePublished} disabled={busy}
            className="px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-semibold rounded-xl disabled:opacity-60">
            {f.published ? 'Dépublier' : 'Publier'}
          </button>
          {f.published && (
            <Link to={`/formations/${f.id}`} target="_blank" className="px-4 py-2 text-sm text-blue-600 font-semibold hover:underline">
              Voir sur le site ↗
            </Link>
          )}
          <button onClick={() => setConfirmDelete(true)} disabled={busy}
            className="ml-auto px-4 py-2 text-sm text-red-600 font-semibold hover:underline disabled:opacity-60">
            Supprimer
          </button>
        </div>
      )}
    </div>
  )
}
