import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { confirmSimulatedPayment, getPayment } from '../../api/payments'
import { getErrorMessage } from '../../api/client'
import { PAYMENT_METHODS, formatPrice } from '../../config/payment'

/**
 * Page de paiement SIMULÉE (développement) : tient la place de la page hébergée
 * d'un vrai prestataire (PayDunya, CinetPay, Wave…). Aucun argent n'est débité.
 */
export default function PaiementSimulation() {
  const { reference } = useParams()
  const navigate = useNavigate()
  const [payment, setPayment] = useState(null)
  const [method, setMethod] = useState('WAVE')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    getPayment(reference)
      .then(p => {
        if (cancelled) return
        if (p.status !== 'PENDING') navigate(`/paiement/retour/${reference}`, { replace: true })
        else setPayment(p)
      })
      .catch(err => !cancelled && setError(getErrorMessage(err, 'Paiement introuvable.')))
    return () => { cancelled = true }
  }, [reference, navigate])

  const submit = async success => {
    setBusy(true)
    setError('')
    try {
      await confirmSimulatedPayment(reference, method, success)
      navigate(`/paiement/retour/${reference}`, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Le paiement a échoué.'))
      setBusy(false)
    }
  }

  if (error && !payment) {
    return <div className="min-h-[60vh] flex items-center justify-center text-red-600">{error}</div>
  }
  if (!payment) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-[80vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-4 py-2.5 rounded-xl mb-4 text-center">
          <strong>Mode simulation</strong> — aucun argent n'est débité. Cette page sera remplacée par celle du prestataire de paiement.
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-lg overflow-hidden">
          <div className="px-6 py-5 text-white" style={{ background: 'linear-gradient(145deg, #0a1628 0%, #0d2045 50%, #0a1e5e 100%)' }}>
            <p className="text-blue-200 text-xs uppercase tracking-wider">Paiement sécurisé</p>
            <p className="font-semibold mt-1">{payment.formationTitle}</p>
            <p className="text-3xl font-bold mt-2">{formatPrice(payment.amount, payment.currency)}</p>
          </div>

          <div className="p-6">
            <p className="text-sm font-semibold text-gray-900 mb-3">Moyen de paiement</p>
            <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Moyen de paiement">
              {PAYMENT_METHODS.map(m => (
                <label key={m.code}
                  className={`border rounded-xl px-4 py-3 text-sm cursor-pointer transition-colors ${
                    method === m.code ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <input type="radio" name="method" value={m.code} checked={method === m.code}
                    onChange={() => setMethod(m.code)} className="sr-only" />
                  {m.label}
                </label>
              ))}
            </div>

            {error && <p className="text-sm text-red-600 mt-4">{error}</p>}

            <button onClick={() => submit(true)} disabled={busy}
              className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl disabled:opacity-60">
              {busy ? 'Traitement…' : `Payer ${formatPrice(payment.amount, payment.currency)}`}
            </button>
            <button onClick={() => submit(false)} disabled={busy}
              className="w-full mt-3 border border-gray-200 text-gray-600 text-sm py-2.5 rounded-xl hover:bg-gray-50 disabled:opacity-60">
              Simuler un paiement refusé
            </button>
            <Link to={`/formations/${payment.formationId}`} className="block text-center text-sm text-gray-500 hover:underline mt-4">
              Annuler et revenir à la formation
            </Link>
            <p className="text-center text-xs text-gray-400 mt-4">Référence {payment.reference}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
