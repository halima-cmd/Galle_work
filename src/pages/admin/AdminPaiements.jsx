import { useCallback, useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { getAdminPayments, rejectPayment, validatePayment } from '../../api/admin'
import { getErrorMessage } from '../../api/client'
import { formatPrice, methodLabel } from '../../config/payment'
import { formatDate } from '../../utils/format'

const TABS = [
  { status: 'PENDING', label: 'En attente' },
  { status: 'PAID',    label: 'Validés' },
  { status: 'FAILED',  label: 'Refusés' },
]

export default function AdminPaiements() {
  const [tab, setTab] = useState('PENDING')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(status =>
    getAdminPayments(status)
      .then(setItems)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger les paiements.'))), [])

  useEffect(() => { load(tab) }, [tab, load])

  const switchTab = status => { setItems(null); setError(''); setNotice(''); setTab(status) }

  // Après validation / refus : la demande quitte la liste "En attente"
  const onDone = (payment, message) => {
    setItems(list => list.filter(p => p.reference !== payment.reference))
    setNotice(message)
  }

  return (
    <AdminLayout title="Paiements à valider" subtitle="Paiements effectués hors plateforme (Wave, Orange Money…)">
      <div role="tablist" className="inline-flex bg-white border border-gray-100 rounded-xl p-1">
        {TABS.map(t => (
          <button key={t.status} role="tab" aria-selected={tab === t.status} onClick={() => switchTab(t.status)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === t.status ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
            {t.label}{tab === t.status && items ? ` (${items.length})` : ''}
          </button>
        ))}
      </div>

      {notice && <p role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">{notice}</p>}
      <LoadState loading={items === null && !error} error={error} onRetry={() => { setError(''); load(tab) }} />

      {items && items.length === 0 && (
        <p className="bg-white border border-gray-100 rounded-2xl p-8 text-sm text-gray-500 text-center">
          {tab === 'PENDING' ? 'Aucune demande en attente. ✓' : 'Aucun paiement dans cette catégorie.'}
        </p>
      )}

      {items && items.length > 0 && (
        <div className="space-y-3">
          {items.map(p => <PaymentRow key={p.reference} p={p} onDone={onDone} />)}
        </div>
      )}
    </AdminLayout>
  )
}

function PaymentRow({ p, onDone }) {
  const [mode, setMode] = useState(null) // null | 'validate' | 'reject'
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = p.status === 'PENDING'

  const act = async () => {
    setBusy(true)
    setError('')
    try {
      if (mode === 'validate') {
        const r = await validatePayment(p.reference)
        onDone(r, `Accès validé pour ${p.userNomComplet} — « ${p.formationTitle} ». Un email lui a été envoyé.`)
      } else {
        const r = await rejectPayment(p.reference, note.trim() || undefined)
        onDone(r, `Demande de ${p.userNomComplet} refusée. Un email lui a été envoyé.`)
      }
    } catch (err) {
      setError(getErrorMessage(err, "L'action a échoué."))
      setBusy(false)
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5" data-reference={p.reference}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="font-semibold text-gray-900">{p.userNomComplet}</p>
          <p className="text-xs text-gray-500">{p.userEmail}{p.userTelephone ? ` · ${p.userTelephone}` : ''}</p>
        </div>
        <p className="text-lg font-bold text-gray-900">{formatPrice(p.amount, p.currency)}</p>
      </div>

      <dl className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm">
        <div className="flex gap-2"><dt className="text-gray-500">Formation :</dt><dd className="text-gray-900">{p.formationTitle}</dd></div>
        <div className="flex gap-2"><dt className="text-gray-500">Moyen :</dt><dd className="text-gray-900">{methodLabel(p.method)}</dd></div>
        <div className="flex gap-2"><dt className="text-gray-500">Réf. déclarée :</dt><dd className="font-mono text-gray-900">{p.externalReference || '—'}</dd></div>
        <div className="flex gap-2"><dt className="text-gray-500">Demandé le :</dt><dd className="text-gray-900">{formatDate(p.createdAt)}</dd></div>
        {!pending && (
          <div className="flex gap-2 sm:col-span-2"><dt className="text-gray-500">Traité :</dt>
            <dd className="text-gray-900">le {formatDate(p.reviewedAt)} par {p.reviewedBy}{p.adminNote ? ` — motif : ${p.adminNote}` : ''}</dd></div>
        )}
      </dl>

      {pending && !mode && (
        <div className="mt-4 flex gap-2">
          <button onClick={() => setMode('validate')} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold rounded-xl">Valider le paiement</button>
          <button onClick={() => setMode('reject')} className="px-4 py-2 border border-gray-200 text-gray-700 hover:bg-gray-50 text-sm font-semibold rounded-xl">Refuser</button>
        </div>
      )}

      {pending && mode && (
        <div className={`mt-4 rounded-xl p-4 ${mode === 'validate' ? 'bg-green-50' : 'bg-red-50'}`}>
          {mode === 'validate' ? (
            <p className="text-sm text-green-800">
              Confirmez-vous avoir reçu <strong>{formatPrice(p.amount, p.currency)}</strong> de {p.userNomComplet} ?
              L'apprenant aura immédiatement accès au cours.
            </p>
          ) : (
            <label className="block text-sm text-red-800">
              Motif du refus (envoyé à l'apprenant, facultatif)
              <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={500} rows={2}
                placeholder="Ex. Transaction introuvable sur notre compte Wave"
                className="mt-1 w-full px-3 py-2 border border-red-200 rounded-sm text-sm outline-none focus:border-red-400 bg-white text-gray-900" />
            </label>
          )}
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button onClick={act} disabled={busy}
              className={`px-4 py-2 text-white text-sm font-semibold rounded-xl disabled:opacity-60 ${mode === 'validate' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'}`}>
              {busy ? '…' : mode === 'validate' ? 'Oui, valider' : 'Confirmer le refus'}
            </button>
            <button onClick={() => { setMode(null); setError('') }} disabled={busy} className="px-4 py-2 text-sm text-gray-600 hover:underline">Annuler</button>
          </div>
        </div>
      )}
    </div>
  )
}
