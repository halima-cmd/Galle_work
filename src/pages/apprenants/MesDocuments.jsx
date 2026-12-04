import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ApprenantLayout from '../../components/apprenant/ApprenantLayout'
import LoadState from '../../components/apprenant/LoadState'
import EmptyState from '../../components/apprenant/EmptyState'
import DocumentList from '../../components/classroom/DocumentList'
import { getMyDocuments } from '../../api/classroom'
import { getErrorMessage } from '../../api/client'

/** Supports PDF déposés par les professeurs, classés par formation puis par étape (module). */
export default function MesDocuments() {
  const [docs, setDocs] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')

  const load = useCallback(() =>
    getMyDocuments()
      .then(setDocs)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger vos documents.'))), [])
  useEffect(() => { load() }, [load])

  const term = q.trim().toLowerCase()
  const shown = (docs || []).filter(d => !term ||
    [d.title, d.formationTitle, d.moduleTitle].some(v => v.toLowerCase().includes(term)))

  // Formation -> étapes -> documents (ordre du back : formation, étape, date d'ajout)
  const groups = []
  for (const d of shown) {
    let g = groups.find(x => x.formationId === d.formationId)
    if (!g) groups.push(g = { formationId: d.formationId, title: d.formationTitle, modules: [] })
    let m = g.modules.find(x => x.code === d.moduleCode)
    if (!m) g.modules.push(m = { code: d.moduleCode, index: d.moduleIndex, title: d.moduleTitle, documents: [] })
    m.documents.push(d)
  }

  return (
    <ApprenantLayout title="Mes documents" subtitle="Les supports PDF de vos cours, déposés par vos professeurs">
      <LoadState loading={docs === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {docs && docs.length === 0 && (
        <EmptyState
          title="Aucun document pour le moment"
          text="Après chaque séance en visio, votre professeur dépose ses supports PDF : ils apparaîtront ici, classés par formation et par étape."
          actionLabel="Voir mes formations"
          actionTo="/apprenant/formations"
        />
      )}

      {docs && docs.length > 0 && (
        <>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un document, une formation…"
            className="w-full max-w-md px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 outline-none focus:border-blue-500" />
          {groups.length === 0 && <p className="text-sm text-gray-500">Aucun document ne correspond à la recherche.</p>}
          {groups.map(g => (
            <section key={g.formationId} className="bg-white rounded-2xl border border-gray-100 p-5">
              <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
                <h2 className="font-bold text-gray-900">{g.title}</h2>
                <Link to={`/learn/${g.formationId}`} className="text-xs text-blue-600 font-semibold hover:underline">Ouvrir le cours →</Link>
              </div>
              <div className="space-y-4">
                {g.modules.map(m => (
                  <div key={m.code}>
                    <p className="text-xs font-bold uppercase text-gray-400 mb-2">Étape {m.index + 1} · {m.title}</p>
                    <DocumentList documents={m.documents} />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </ApprenantLayout>
  )
}
