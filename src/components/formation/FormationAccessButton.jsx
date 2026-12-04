import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { createPayment, declarePayment, getAccess } from '../../api/payments'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { MANUAL_PAYMENT_METHODS, PAYMENT_INSTRUCTIONS, formatPrice, methodLabel } from '../../config/payment'
import { formatDate, formatDateTime } from '../../utils/format'
import { sessionStatus } from '../../utils/classroom'
import JoinSessionButton from '../classroom/JoinSessionButton'
import { useNow } from '../../hooks/useNow'

/**
 * Zone d'action de la fiche formation :
 * - gratuite, ou payante validée -> "Commencer la formation" ;
 * - payante, paiement hors plateforme -> l'apprenant déclare avoir payé, puis attend la validation de l'admin ;
 * - payante, paiement en ligne (si un prestataire est branché) -> "Payer … et accéder" ;
 * - visiteur sur une formation payante -> connexion, puis retour sur la fiche.
 * Le back fait foi pour le prix, l'accès et l'état de la demande.
 */
export default function FormationAccessButton({ formation }) {
  const navigate = useNavigate()
  const token = useAuthStore(s => s.token)
  const frontIsFree = Boolean(formation.free)

  const [access, setAccess] = useState(null) // null = inconnu / chargement
  const [error, setError] = useState('')

  const loadAccess = useCallback(() =>
    getAccess(formation.id)
      .then(setAccess)
      .catch(err => setError(getErrorMessage(err, "Impossible de vérifier l'accès à cette formation."))), [formation.id])

  useEffect(() => { if (token) loadAccess() }, [token, loadAccess])

  const start = () => navigate(`/learn/${formation.id}`)
  const btn = 'w-full font-semibold py-3 rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2'

  // Visiteur non connecté
  if (!token) {
    return frontIsFree ? (
      <button onClick={start} className={`${btn} bg-green-500 hover:bg-green-600 text-white`}>Commencer la formation</button>
    ) : (
      <>
        <button onClick={() => navigate('/login', { state: { from: `/formations/${formation.id}` } })}
          className={`${btn} bg-blue-600 hover:bg-blue-700 text-white`}>
          Acheter la formation
        </button>
        <p className="text-center text-xs text-gray-500 mt-2">Connectez-vous pour accéder à cette formation.</p>
      </>
    )
  }

  if (error && !access) return <p className="text-sm text-red-600 text-center">{error}</p>
  if (!access) return <button disabled className={`${btn} bg-gray-200 text-gray-500`}>Vérification…</button>

  if (access.canAccess) {
    return (
      <>
        {access.paid && (
          <p className="text-center text-xs font-semibold text-green-700 bg-green-50 rounded-lg py-1.5 mb-3">✓ Accès validé</p>
        )}
        <LiveSession formation={formation} />
        <button onClick={start} className={`${btn} bg-green-500 hover:bg-green-600 text-white`}>Commencer la formation</button>
      </>
    )
  }

  // Demande déjà envoyée : en attente de l'admin
  if (access.request?.status === 'PENDING') {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900" role="status">
        <p className="font-semibold">Demande en attente de validation</p>
        <p className="mt-1 text-amber-800">
          Envoyée le {formatDate(access.request.createdAt)} ({methodLabel(access.request.method)}
          {access.request.externalReference ? ` · réf. ${access.request.externalReference}` : ''}).
          Vous recevrez un email dès que l'administrateur aura validé votre paiement.
        </p>
      </div>
    )
  }

  // Paiement en ligne disponible (futur prestataire)
  if (access.onlinePayment) {
    return <OnlinePay formation={formation} access={access} onAlreadyPaid={loadAccess} btn={btn} />
  }

  return <DeclarePaymentForm formation={formation} access={access} onDeclared={setAccess} btn={btn} />
}

/** Paiement hors plateforme : déclaration "j'ai déjà payé". */
function DeclarePaymentForm({ formation, access, onDeclared, btn }) {
  const [method, setMethod] = useState('WAVE')
  const [reference, setReference] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const price = formatPrice(access.price, access.currency)
  const rejected = access.request?.status === 'FAILED' ? access.request : null

  const submit = async e => {
    e.preventDefault()
    if (!confirmed) return
    setBusy(true)
    setError('')
    try {
      const request = await declarePayment(formation.id, method, reference.trim() || undefined)
      onDeclared({ ...access, request })
    } catch (err) {
      const fields = getFieldErrors(err)
      setError(Object.values(fields)[0] || getErrorMessage(err, "Impossible d'envoyer votre demande."))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {rejected && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
          <p className="font-semibold">Votre précédente demande a été refusée.</p>
          {rejected.adminNote && <p className="mt-0.5">Motif : {rejected.adminNote}</p>}
        </div>
      )}

      <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-900">
        <p className="font-semibold">Paiement hors plateforme</p>
        <p className="mt-1">1. Réglez <strong>{price}</strong>. {PAYMENT_INSTRUCTIONS}</p>
        <p className="mt-0.5">2. Confirmez ci-dessous : l'administrateur valide votre paiement et vous donne accès au cours.</p>
      </div>

      <label className="block text-xs font-medium text-gray-700">
        Moyen de paiement utilisé
        <select value={method} onChange={e => setMethod(e.target.value)}
          className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-sm text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white">
          {MANUAL_PAYMENT_METHODS.map(m => <option key={m.code} value={m.code}>{m.label}</option>)}
        </select>
      </label>

      <label className="block text-xs font-medium text-gray-700">
        Référence de la transaction <span className="font-normal text-gray-400">(facultatif)</span>
        <input value={reference} onChange={e => setReference(e.target.value)} maxLength={100}
          placeholder="Ex. ID de transaction Wave"
          className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-sm text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
      </label>

      <label className="flex items-start gap-2.5 cursor-pointer text-xs text-gray-700">
        <input type="checkbox" name="confirmed" checked={confirmed} onChange={e => setConfirmed(e.target.checked)}
          className="w-4 h-4 accent-blue-600 mt-0.5 flex-shrink-0" />
        <span>Je confirme avoir déjà payé <strong>{price}</strong> pour cette formation.</span>
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <button type="submit" disabled={!confirmed || busy} className={`${btn} bg-blue-600 hover:bg-blue-700 text-white`}>
        {busy ? 'Envoi…' : "Envoyer ma demande d'accès"}
      </button>
    </form>
  )
}

/** Paiement en ligne via le prestataire configuré (inactif tant qu'aucun prestataire n'est branché). */
function OnlinePay({ formation, access, onAlreadyPaid, btn }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const pay = async () => {
    setBusy(true)
    setError('')
    try {
      const { checkoutUrl } = await createPayment(formation.id)
      window.location.assign(checkoutUrl)
    } catch (err) {
      if (err.response?.status === 409) onAlreadyPaid()
      else setError(getErrorMessage(err, 'Impossible de démarrer le paiement.'))
      setBusy(false)
    }
  }

  return (
    <>
      <button onClick={pay} disabled={busy} className={`${btn} bg-blue-600 hover:bg-blue-700 text-white`}>
        {busy ? 'Redirection…' : `Payer ${formatPrice(access.price, access.currency)} et accéder`}
      </button>
      {error && <p className="text-center text-xs text-red-600 mt-2">{error}</p>}
    </>
  )
}

/**
 * Pour un apprenant ayant accès : séance en visio en cours (bouton « Rejoindre », entrée directe dans la salle)
 * ou prochaine séance annoncée.
 */
function LiveSession({ formation }) {
  const now = useNow()
  const modules = (formation.modules || []).filter(m => m.sessionStartsAt)
  const withStatus = modules.map(m => ({ m, status: sessionStatus(m.sessionStartsAt, m.sessionDurationMinutes, now) }))
  const open = withStatus.find(x => x.status === 'OPEN')
  const next = withStatus.filter(x => x.status === 'UPCOMING')
    .sort((a, b) => new Date(a.m.sessionStartsAt) - new Date(b.m.sessionStartsAt))[0]
  if (!open && !next) return null
  const index = x => formation.modules.indexOf(x.m) + 1

  if (open) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-3 text-sm" role="status">
        <p className="font-semibold text-red-800">Cours en direct maintenant</p>
        <p className="text-red-700 mt-0.5 mb-3">Étape {index(open)} · {open.m.title}</p>
        <JoinSessionButton formationId={formation.id} moduleCode={open.m.code}
          session={{ status: 'OPEN', startsAt: open.m.sessionStartsAt }} className="[&>button]:w-full [&>button]:justify-center" />
      </div>
    )
  }
  return (
    <div className="bg-blue-50 rounded-xl p-3 mb-3 text-sm text-blue-900">
      <p className="font-semibold">Prochaine séance en visio</p>
      <p className="text-blue-800 mt-0.5">Étape {index(next)} · {next.m.title}</p>
      <p className="text-xs text-blue-700 mt-0.5">{formatDateTime(next.m.sessionStartsAt)}</p>
    </div>
  )
}

