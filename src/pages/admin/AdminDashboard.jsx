import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { getAdminPayments, getAdminStats } from '../../api/admin'
import { getErrorMessage } from '../../api/client'
import { formatPrice, methodLabel } from '../../config/payment'
import { formatDate } from '../../utils/format'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState([])
  const [error, setError] = useState('')

  const load = () =>
    Promise.all([getAdminStats(), getAdminPayments('PENDING')])
      .then(([s, p]) => { setStats(s); setPending(p) })
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger le tableau de bord.')))

  useEffect(() => { load() }, [])

  const tiles = stats ? [
    { label: 'Demandes en attente', value: stats.demandesEnAttente, to: '/admin/paiements', accent: stats.demandesEnAttente > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : '' },
    { label: 'Utilisateurs',        value: stats.utilisateurs, to: '/admin/utilisateurs' },
    { label: 'Paiements validés',   value: stats.paiementsValides },
    { label: "Chiffre d'affaires",  value: formatPrice(stats.chiffreAffaires, stats.devise) },
    { label: 'Formations suivies',  value: stats.formationsSuivies },
    { label: 'Certificats délivrés', value: stats.certificats },
  ] : []

  return (
    <AdminLayout title="Tableau de bord" subtitle="Vue d'ensemble de la plateforme">
      <LoadState loading={!stats && !error} error={error} onRetry={() => { setError(''); load() }} />

      {stats && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {tiles.map(t => {
              const content = (
                <>
                  <p className="text-2xl font-bold text-gray-900">{t.value}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{t.label}</p>
                </>
              )
              const cls = `block bg-white rounded-2xl p-5 border border-gray-100 ${t.accent || ''}`
              return t.to
                ? <Link key={t.label} to={t.to} className={`${cls} hover:shadow-sm transition-shadow`}>{content}</Link>
                : <div key={t.label} className={cls}>{content}</div>
            })}
          </div>

          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-900 text-lg">Dernières demandes à valider</h2>
              <Link to="/admin/paiements" className="text-blue-600 text-sm hover:underline">Tout voir</Link>
            </div>
            {pending.length === 0 ? (
              <p className="bg-white border border-gray-100 rounded-2xl p-6 text-sm text-gray-500 text-center">
                Aucune demande en attente. ✓
              </p>
            ) : (
              <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
                {pending.slice(0, 5).map(p => (
                  <div key={p.reference} className="p-4 flex items-center gap-4 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-sm text-gray-900">{p.userNomComplet} <span className="font-normal text-gray-400">· {p.userEmail}</span></p>
                      <p className="text-xs text-gray-500">{p.formationTitle} · {formatPrice(p.amount, p.currency)} · {methodLabel(p.method)} · {formatDate(p.createdAt)}</p>
                    </div>
                    <Link to="/admin/paiements" className="text-xs font-semibold text-blue-600 hover:underline">Traiter →</Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </AdminLayout>
  )
}
