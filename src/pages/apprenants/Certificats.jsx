import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import ApprenantLayout from '../../components/apprenant/ApprenantLayout'
import LoadState from '../../components/apprenant/LoadState'
import EmptyState from '../../components/apprenant/EmptyState'
import CertificateView from '../../components/apprenant/CertificateView'
import { useEnrollments } from '../../hooks/useEnrollments'
import { useAuthStore } from '../../store/authStore'
import { formatDate } from '../../utils/format'

export default function Certificats() {
  const { loading, error, retry, enCours, terminees } = useEnrollments()
  const user = useAuthStore(s => s.user)
  const [params, setParams] = useSearchParams()

  const certificats = terminees.filter(e => e.certificateCode)
  const openCode = params.get('code')
  const opened = certificats.find(e => e.certificateCode === openCode)

  const open = code => setParams({ code })
  const close = () => setParams({})

  // Échap ferme l'aperçu
  useEffect(() => {
    if (!opened) return
    const onKey = ev => ev.key === 'Escape' && setParams({})
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [opened, setParams])

  // Formation en cours la plus avancée, pour guider vers un premier certificat
  const closest = [...enCours].sort((a, b) => b.progress - a.progress)[0]

  return (
    <ApprenantLayout title="Certificats" subtitle="Vos certificats de réussite">
      <LoadState loading={loading} error={error} onRetry={retry} />

      {!loading && !error && certificats.length === 0 && (
        closest ? (
          <EmptyState
            title="Pas encore de certificat"
            text={`Terminez « ${closest.formation.title} » (déjà ${closest.progress} %) pour obtenir votre premier certificat.`}
            actionLabel="Continuer ma formation"
            actionTo={`/learn/${closest.formationId}`}
          />
        ) : (
          <EmptyState
            title="Pas encore de certificat"
            text="Un certificat de réussite vous est délivré à la fin de chaque formation. Commencez une formation pour obtenir le vôtre."
            actionLabel="Accéder aux formations"
            actionTo="/formations"
          />
        )
      )}

      {certificats.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-4">
          {certificats.map(e => (
            <div key={e.certificateCode} className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col">
              <div className="flex items-start gap-4">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900">{e.formation.title}</h3>
                  <p className="text-xs text-gray-500 mt-1">Délivré le {formatDate(e.completedAt)}</p>
                  <p className="text-xs text-gray-500">N° <span className="font-mono text-gray-700">{e.certificateCode}</span></p>
                </div>
              </div>
              <button onClick={() => open(e.certificateCode)}
                className="mt-4 self-start px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-full hover:bg-blue-700 transition-colors">
                Voir et imprimer
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Lien vers un certificat qui n'existe pas (ou pas à cet utilisateur) */}
      {!loading && !error && openCode && !opened && (
        <p className="text-sm text-red-600">Certificat introuvable.</p>
      )}

      {/* ── Aperçu du certificat ── */}
      {opened && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 print:bg-transparent print:p-0"
          role="dialog" aria-modal="true" aria-label={`Certificat ${opened.certificateCode}`} onClick={close}>
          <div className="w-full max-w-3xl" onClick={ev => ev.stopPropagation()}>
            <div className="rounded-xl overflow-hidden shadow-2xl">
              <CertificateView
                nomComplet={user?.nomComplet}
                formation={opened.formation}
                lessonsCount={opened.totalLessons}
                completedAt={opened.completedAt}
                code={opened.certificateCode}
              />
            </div>
            <div className="mt-4 flex justify-end gap-3 print:hidden">
              <button onClick={close} className="px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-100">
                Fermer
              </button>
              <button onClick={() => window.print()} className="px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700">
                Imprimer / Enregistrer en PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </ApprenantLayout>
  )
}
