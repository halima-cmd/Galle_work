import { useState } from 'react'
import { downloadDocument, openDocument } from '../../utils/classroom'
import { formatDate, formatSize } from '../../utils/format'

/** Liste de PDF avec « Ouvrir » et « Télécharger ». onDelete (facultatif) : bouton Supprimer (professeur). */
export default function DocumentList({ documents, onDelete, empty = 'Aucun document pour le moment.' }) {
  const [error, setError] = useState('')
  const [confirm, setConfirm] = useState(null)

  if (!documents?.length) return <p className="text-sm text-gray-400">{empty}</p>

  return (
    <div>
      <ul className="divide-y divide-gray-100 border border-gray-100 rounded-xl bg-white">
        {documents.map(d => (
          <li key={d.id} className="flex items-center gap-3 p-3" data-document-id={d.id}>
            <span className="w-9 h-9 rounded-lg bg-red-50 text-red-600 text-[10px] font-bold flex items-center justify-center flex-shrink-0">PDF</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-900 truncate">{d.title}</p>
              <p className="text-xs text-gray-400">
                {formatSize(d.sizeBytes)} · ajouté le {formatDate(d.uploadedAt)}{d.uploadedByName ? ` par ${d.uploadedByName}` : ''}
              </p>
            </div>
            {confirm === d.id ? (
              <span className="flex items-center gap-2 text-xs">
                <span className="text-red-700">Supprimer ?</span>
                <button type="button" onClick={async () => { setError(await onDelete(d)); setConfirm(null) }}
                  className="px-2.5 py-1 bg-red-600 text-white font-semibold rounded-lg">Oui</button>
                <button type="button" onClick={() => setConfirm(null)} className="text-gray-500 hover:underline">Non</button>
              </span>
            ) : (
              <span className="flex items-center gap-1 flex-shrink-0">
                <button type="button" onClick={async () => setError(await openDocument(d.id))}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 rounded-lg">Ouvrir</button>
                <button type="button" onClick={async () => setError(await downloadDocument(d.id, d.title))}
                  className="px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50 rounded-lg">Télécharger</button>
                {onDelete && (
                  <button type="button" onClick={() => setConfirm(d.id)} aria-label={`Supprimer ${d.title}`}
                    className="px-2 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg">✕</button>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="text-xs text-red-600 mt-1">{error}</p>}
    </div>
  )
}
