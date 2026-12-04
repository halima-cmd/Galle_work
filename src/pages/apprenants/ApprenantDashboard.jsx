import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import ApprenantLayout from '../../components/apprenant/ApprenantLayout'
import LoadState from '../../components/apprenant/LoadState'
import EmptyState from '../../components/apprenant/EmptyState'
import UpcomingSessions from '../../components/classroom/UpcomingSessions'
import { useEnrollments } from '../../hooks/useEnrollments'
import { categoryClass, formatDate } from '../../utils/format'

export default function ApprenantDashboard() {
  const user = useAuthStore(s => s.user)
  const { loading, error, retry, items, enCours, terminees } = useEnrollments()
  const certificats = terminees.filter(e => e.certificateCode)
  const avgProgress = items.length ? Math.round(items.reduce((a, e) => a + e.progress, 0) / items.length) : 0

  return (
    <ApprenantLayout title="Tableau de bord" subtitle={`Bienvenue, ${user?.prenom ?? ''}`}>
      <LoadState loading={loading} error={error} onRetry={retry} />

      {/* Séances en visio à venir ou en cours (masqué s'il n'y en a pas) */}
      <UpcomingSessions />

      {/* ── NOUVEL UTILISATEUR : tableau de bord vide ── */}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title="Votre parcours commence ici"
          text="Vous n'avez pas encore commencé de formation. Choisissez-en une dans notre catalogue : votre progression, vos formations terminées et vos certificats apparaîtront ici."
          actionLabel="Accéder aux formations"
          actionTo="/formations"
        />
      )}

      {items.length > 0 && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Formations suivies',   value: items.length,       color: 'bg-blue-50 text-blue-600' },
              { label: 'Formations terminées', value: terminees.length,   color: 'bg-green-50 text-green-600' },
              { label: 'Progression moyenne',  value: `${avgProgress}%`,  color: 'bg-purple-50 text-purple-600' },
              { label: 'Certificats obtenus',  value: certificats.length, color: 'bg-amber-50 text-amber-600' },
            ].map(s => (
              <div key={s.label} className="bg-white rounded-2xl p-5 border border-gray-100">
                <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* ── EN COURS ── */}
          {enCours.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 text-lg">Formations en cours</h2>
                <Link to="/formations" className="text-blue-600 text-sm hover:underline">+ Découvrir d'autres formations</Link>
              </div>
              <div className="space-y-4">
                {enCours.map(e => {
                  const next = e.nextLesson
                  return (
                    <div key={e.formationId} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-sm transition-shadow">
                      <div className="flex flex-col sm:flex-row">
                        {e.formation.imageUrl
                          ? <img src={e.formation.imageUrl} alt={e.formation.title} className="w-full sm:w-40 h-32 sm:h-auto object-cover flex-shrink-0" />
                          : <div className="w-full sm:w-40 h-32 sm:h-auto bg-gradient-to-br from-blue-600 to-[#0d2045] flex-shrink-0" />}
                        <div className="flex-1 p-5">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${categoryClass(e.formation.category)}`}>
                            {e.formation.category}
                          </span>
                          <h3 className="font-semibold text-gray-900 mt-1 mb-3">{e.formation.title}</h3>
                          <div className="mb-3">
                            <div className="flex justify-between text-xs text-gray-500 mb-1">
                              <span>{e.completedCount}/{e.totalLessons} leçons</span>
                              <span className="font-semibold text-gray-700">{e.progress}%</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2">
                              <div className="h-2 rounded-full bg-blue-600 transition-all" style={{ width: `${e.progress}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            {next && (
                              <p className="text-xs text-gray-500">
                                ▶ {e.completedCount === 0 ? 'Première leçon' : 'Prochaine leçon'} : <span className="text-gray-700">{next.title}</span>
                              </p>
                            )}
                            <Link to={`/learn/${e.formationId}`}
                              className="ml-auto px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-full hover:bg-blue-700 transition-colors">
                              {e.completedCount === 0 ? 'Commencer →' : 'Continuer →'}
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}

          {/* ── TERMINÉES ── */}
          {terminees.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 text-lg">Formations terminées</h2>
                {enCours.length === 0 && (
                  <Link to="/formations" className="text-blue-600 text-sm hover:underline">+ Découvrir d'autres formations</Link>
                )}
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {terminees.map(e => (
                  <div key={e.formationId} className="bg-white rounded-2xl border border-gray-100 p-5 flex gap-4 items-start">
                    {e.formation.imageUrl
                      ? <img src={e.formation.imageUrl} alt="" className="w-16 h-16 rounded-xl object-cover flex-shrink-0" />
                      : <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-600 to-[#0d2045] flex-shrink-0" />}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-gray-900 text-sm">{e.formation.title}</h3>
                      <p className="text-xs text-green-700 mt-1">✓ Terminée le {formatDate(e.completedAt)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{e.totalLessons} leçons</p>
                      <Link to={`/learn/${e.formationId}`} className="inline-block mt-2 text-xs text-blue-600 font-semibold hover:underline">
                        Revoir la formation
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ── CERTIFICATS ── */}
          {certificats.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-gray-900 text-lg">Mes certificats</h2>
                <Link to="/apprenant/certificats" className="text-blue-600 text-sm hover:underline">Tous mes certificats</Link>
              </div>
              <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100">
                {certificats.map(e => (
                  <div key={e.certificateCode} className="p-5 flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-gray-900 text-sm">{e.formation.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        N° <span className="font-mono">{e.certificateCode}</span> · délivré le {formatDate(e.completedAt)}
                      </p>
                    </div>
                    <Link to={`/apprenant/certificats?code=${e.certificateCode}`}
                      className="text-xs text-blue-600 font-semibold hover:underline flex-shrink-0">
                      Voir →
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </ApprenantLayout>
  )
}
