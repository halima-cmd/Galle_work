import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import TeacherLayout from '../../components/admin/TeacherLayout'
import LoadState from '../../components/apprenant/LoadState'
import JoinSessionButton from '../../components/classroom/JoinSessionButton'
import { getTeacherFormations } from '../../api/teacher'
import { getErrorMessage } from '../../api/client'
import { useAuthStore } from '../../store/authStore'
import { formatDateTime } from '../../utils/format'

export default function ProfesseurFormations() {
  const isAdmin = useAuthStore(s => s.role === 'ROLE_ADMIN')
  const prenom = useAuthStore(s => s.user?.prenom)
  const passwordChanged = useLocation().state?.passwordChanged
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() =>
    getTeacherFormations()
      .then(setItems)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger vos formations.'))), [])
  useEffect(() => { load() }, [load])

  return (
    <TeacherLayout title={isAdmin ? 'Séances et PDF' : 'Mes formations'}
      subtitle={isAdmin ? 'Toutes les formations : séances en visio et documents' : 'Planifiez vos séances en visio et déposez vos supports PDF'}>
      {passwordChanged && (
        <p role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">
          Votre mot de passe est enregistré.
        </p>
      )}
      <LoadState loading={items === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {!isAdmin && items && items.length > 0 && <ToPlan items={items} prenom={prenom} />}

      {items && items.length === 0 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-8 text-center">
          <p className="font-semibold text-gray-900">Aucune formation ne vous est encore assignée</p>
          <p className="text-sm text-gray-500 mt-1">L'administrateur doit vous ajouter comme professeur d'une formation.</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {(items || []).map(f => (
          <div key={f.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col" data-formation-id={f.id}>
            <div className="flex gap-4 p-5">
              {f.imageUrl
                ? <img src={f.imageUrl} alt="" className="w-20 h-20 rounded-xl object-cover flex-shrink-0" />
                : <div className="w-20 h-20 rounded-xl bg-gradient-to-br from-blue-600 to-[#0d2045] flex-shrink-0" />}
              <div className="min-w-0">
                {!f.published && <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Brouillon</span>}
                <p className="font-semibold text-gray-900">{f.title}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {f.scheduledCount}/{f.modulesCount} séance{f.modulesCount > 1 ? 's' : ''} planifiée{f.scheduledCount > 1 ? 's' : ''}
                  {' · '}{f.documentsCount} PDF · {f.participants} inscrit{f.participants > 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div className="px-5 pb-5 mt-auto space-y-3">
              {f.nextSession ? (
                <div className={`rounded-xl p-3 text-sm ${f.nextSession.status === 'OPEN' ? 'bg-red-50 text-red-800' : 'bg-blue-50 text-blue-900'}`}>
                  <p className="font-semibold">{f.nextSession.status === 'OPEN' ? 'Séance en cours' : 'Prochaine séance'} : {f.nextSession.moduleTitle}</p>
                  <p className="text-xs mt-0.5">{formatDateTime(f.nextSession.startsAt)}</p>
                  {f.nextSession.status === 'OPEN' && (
                    <JoinSessionButton asTeacher size="sm" className="mt-2" formationId={f.id} moduleCode={f.nextSession.moduleCode}
                      session={{ status: 'OPEN', startsAt: f.nextSession.startsAt }} />
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-400">Aucune séance à venir.</p>
              )}
              {f.modulesCount > f.scheduledCount && (
                <p className="text-xs font-semibold text-amber-700">
                  {f.modulesCount - f.scheduledCount} étape{f.modulesCount - f.scheduledCount > 1 ? 's' : ''} sans séance
                </p>
              )}
              <Link to={`/professeur/formations/${f.id}`}
                className="block text-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl">
                {f.modulesCount > f.scheduledCount ? 'Planifier les séances →' : 'Gérer les séances et les PDF →'}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </TeacherLayout>
  )
}

/** Accueil du professeur : ce qu'il reste à planifier, avec un accès direct. */
function ToPlan({ items, prenom }) {
  const todo = items.filter(f => f.modulesCount > f.scheduledCount)
  const steps = todo.reduce((n, f) => n + f.modulesCount - f.scheduledCount, 0)
  if (steps === 0) {
    return (
      <p className="bg-white border border-gray-100 rounded-2xl px-5 py-4 text-sm text-gray-700">
        Toutes les étapes de vos formations ont une séance planifiée.
      </p>
    )
  }
  return (
    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-5" data-to-plan>
      <p className="font-semibold text-blue-900">
        {prenom ? `Bonjour ${prenom}, ` : ''}{steps} étape{steps > 1 ? 's' : ''} attend{steps > 1 ? 'ent' : ''} encore une séance en visio.
      </p>
      <p className="text-sm text-blue-900/80 mt-1">Choisissez la date et l'heure de chaque séance : vos apprenants seront prévenus par email la veille et 1 h avant.</p>
      <div className="flex flex-wrap gap-2 mt-3">
        {todo.map(f => (
          <Link key={f.id} to={`/professeur/formations/${f.id}`}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl">
            {f.title} ({f.modulesCount - f.scheduledCount})
          </Link>
        ))}
      </div>
    </div>
  )
}
