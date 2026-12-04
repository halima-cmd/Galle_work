import { useState } from 'react'
import { Link } from 'react-router-dom'
import ApprenantLayout from '../../components/apprenant/ApprenantLayout'
import LoadState from '../../components/apprenant/LoadState'
import EmptyState from '../../components/apprenant/EmptyState'
import { useEnrollments } from '../../hooks/useEnrollments'
import { categoryClass, formatDate } from '../../utils/format'

const TABS = [
  { key: 'all',      label: 'Toutes' },
  { key: 'EN_COURS', label: 'En cours' },
  { key: 'TERMINEE', label: 'Terminées' },
]

export default function MesFormations() {
  const { loading, error, retry, items, enCours, terminees } = useEnrollments()
  const [tab, setTab] = useState('all')

  const counts = { all: items.length, EN_COURS: enCours.length, TERMINEE: terminees.length }
  const shown = tab === 'all' ? items : items.filter(e => e.status === tab)

  return (
    <ApprenantLayout title="Mes formations" subtitle="Toutes les formations que vous avez commencées">
      <LoadState loading={loading} error={error} onRetry={retry} />

      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Aucune formation pour le moment"
          text="Les formations que vous commencez apparaissent ici, avec votre progression. Parcourez le catalogue pour commencer."
          actionLabel="Accéder aux formations"
          actionTo="/formations"
        />
      )}

      {items.length > 0 && (
        <>
          {/* Onglets */}
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div role="tablist" className="inline-flex bg-white border border-gray-100 rounded-xl p-1">
              {TABS.map(t => (
                <button key={t.key} role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    tab === t.key ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {t.label} <span className={tab === t.key ? 'text-blue-100' : 'text-gray-400'}>({counts[t.key]})</span>
                </button>
              ))}
            </div>
            <Link to="/formations" className="text-blue-600 text-sm hover:underline">+ Découvrir d'autres formations</Link>
          </div>

          {shown.length === 0 ? (
            <p className="text-sm text-gray-500 bg-white border border-gray-100 rounded-2xl p-8 text-center">
              {tab === 'TERMINEE'
                ? "Vous n'avez pas encore terminé de formation. Continuez, vous y êtes presque !"
                : 'Aucune formation en cours : toutes vos formations sont terminées.'}
            </p>
          ) : (
            <div className="space-y-4">
              {shown.map(e => <FormationCard key={e.formationId} e={e} />)}
            </div>
          )}
        </>
      )}
    </ApprenantLayout>
  )
}

function FormationCard({ e }) {
  const done = e.status === 'TERMINEE'
  const next = e.nextLesson

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-sm transition-shadow">
      <div className="flex flex-col sm:flex-row">
        {e.formation.imageUrl
          ? <img src={e.formation.imageUrl} alt={e.formation.title} className="w-full sm:w-44 h-32 sm:h-auto object-cover flex-shrink-0" />
          : <div className="w-full sm:w-44 h-32 sm:h-auto bg-gradient-to-br from-blue-600 to-[#0d2045] flex-shrink-0" />}
        <div className="flex-1 p-5">
          <div className="flex items-start justify-between gap-3 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryClass(e.formation.category)}`}>
              {e.formation.category}
            </span>
            {done
              ? <span className="bg-green-100 text-green-700 text-xs font-bold px-3 py-1 rounded-full flex-shrink-0">✓ Terminée</span>
              : <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-full flex-shrink-0">En cours</span>}
          </div>
          <h3 className="font-semibold text-gray-900">{e.formation.title}</h3>
          <p className="text-xs text-gray-400 mt-1">
            Commencée le {formatDate(e.enrolledAt)}
            {done ? ` · terminée le ${formatDate(e.completedAt)}` : ` · dernière activité le ${formatDate(e.lastActivityAt)}`}
          </p>

          {/* Progression */}
          <div className="my-3">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>{e.completedCount}/{e.totalLessons} leçons</span>
              <span className="font-semibold text-gray-700">{e.progress}%</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div className={`h-2 rounded-full transition-all ${done ? 'bg-green-500' : 'bg-blue-600'}`} style={{ width: `${e.progress}%` }} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            {!done && next && (
              <p className="text-xs text-gray-500">
                ▶ {e.completedCount === 0 ? 'Première leçon' : 'Prochaine leçon'} : <span className="text-gray-700">{next.title}</span>
              </p>
            )}
            <div className="flex gap-2 ml-auto">
              {done ? (
                <>
                  <Link to={`/learn/${e.formationId}`}
                    className="px-4 py-2 border border-gray-200 text-gray-700 text-xs font-semibold rounded-full hover:bg-gray-50 transition-colors">
                    Revoir
                  </Link>
                  {e.certificateCode && (
                    <Link to={`/apprenant/certificats?code=${e.certificateCode}`}
                      className="px-4 py-2 bg-green-500 text-white text-xs font-semibold rounded-full hover:bg-green-600 transition-colors">
                      Voir le certificat
                    </Link>
                  )}
                </>
              ) : (
                <Link to={`/learn/${e.formationId}`}
                  className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-full hover:bg-blue-700 transition-colors">
                  {e.completedCount === 0 ? 'Commencer →' : 'Continuer →'}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
