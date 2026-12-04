import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getPayment } from '../../api/payments'
import { getErrorMessage } from '../../api/client'
import { formatPrice, methodLabel } from '../../config/payment'
import { formatDate } from '../../utils/format'

const POLL_MS = 2000
const MAX_POLLS = 15 // ~30 s : délai laissé au prestataire pour confirmer (webhook)

/** Page de retour après paiement : affiche le résultat confirmé par le back. */
export default function PaiementRetour() {
  const { reference } = useParams()
  const [payment, setPayment] = useState(null)
  const [error, setError] = useState('')
  const [timedOut, setTimedOut] = useState(false)

  useEffect(() => {
    let cancelled = false
    let timer
    let polls = 0
    const load = () =>
      getPayment(reference)
        .then(p => {
          if (cancelled) return
          setPayment(p)
          // En attente : le prestataire n'a pas encore confirmé, on réinterroge le back.
          if (p.status === 'PENDING') {
            if (++polls < MAX_POLLS) timer = setTimeout(load, POLL_MS)
            else setTimedOut(true)
          }
        })
        .catch(err => !cancelled && setError(getErrorMessage(err, 'Paiement introuvable.')))
    load()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [reference])

  const card = (icon, iconBg, title, text, actions) => (
    <div className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-100 shadow-lg p-8 text-center">
        {icon && <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-5 ${iconBg}`}>{icon}</div>}
        <h1 className="text-2xl font-bold text-gray-900 text-center">{title}</h1>
        <p className="text-gray-500 text-sm mt-2">{text}</p>
        {payment && (
          <dl className="mt-6 text-sm text-left bg-gray-50 rounded-xl p-4 space-y-1.5">
            <div className="flex justify-between gap-4"><dt className="text-gray-500">Formation</dt><dd className="font-medium text-gray-900 text-right">{payment.formationTitle}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-gray-500">Montant</dt><dd className="font-medium text-gray-900">{formatPrice(payment.amount, payment.currency)}</dd></div>
            {payment.method && <div className="flex justify-between gap-4"><dt className="text-gray-500">Moyen</dt><dd className="text-gray-900">{methodLabel(payment.method)}</dd></div>}
            {payment.paidAt && <div className="flex justify-between gap-4"><dt className="text-gray-500">Date</dt><dd className="text-gray-900">{formatDate(payment.paidAt)}</dd></div>}
            <div className="flex justify-between gap-4"><dt className="text-gray-500">Référence</dt><dd className="font-mono text-xs text-gray-900">{payment.reference}</dd></div>
          </dl>
        )}
        <div className="mt-6 flex flex-col gap-3">{actions}</div>
      </div>
    </div>
  )

  const primary = 'bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl'
  const secondary = 'text-sm text-blue-600 hover:underline'

  if (error) {
    return card(null, null, 'Paiement introuvable', error,
      <Link to="/formations" className={primary}>Voir les formations</Link>)
  }
  if (!payment || (payment.status === 'PENDING' && !timedOut)) {
    return card(<div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />, 'bg-blue-50',
      'Confirmation du paiement…', 'Nous attendons la confirmation de votre paiement. Ne fermez pas cette page.', null)
  }

  switch (payment.status) {
    case 'PAID':
      return card(null, null, 'Paiement confirmé',
        'Merci ! Vous avez maintenant accès à la formation complète.',
        <>
          <Link to={`/learn/${payment.formationId}`} className={primary}>Accéder au cours</Link>
          <Link to="/apprenant" className={secondary}>Mon tableau de bord</Link>
        </>)
    case 'FAILED':
      return card(null, null, 'Paiement refusé',
        "Votre paiement n'a pas abouti. Aucun montant n'a été débité. Vous pouvez réessayer.",
        <Link to={`/formations/${payment.formationId}`} className={primary}>Réessayer</Link>)
    case 'CANCELLED':
      return card(null, null, 'Paiement annulé',
        'Ce paiement a été annulé ou remplacé par une nouvelle tentative.',
        <Link to={`/formations/${payment.formationId}`} className={primary}>Revenir à la formation</Link>)
    default: // toujours en attente après le délai
      return card(null, null, 'Paiement en attente',
        "La confirmation n'est pas encore arrivée. Si vous avez payé, l'accès sera débloqué dès réception ; revenez sur cette page dans quelques instants.",
        <>
          <button onClick={() => window.location.reload()} className={primary}>Actualiser</button>
          <Link to={`/formations/${payment.formationId}`} className={secondary}>Revenir à la formation</Link>
        </>)
  }
}
