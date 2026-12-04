/** "1 décembre 2026" */
export const formatDate = iso =>
  iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''

/** Couleur du badge de catégorie */
export const categoryClass = c => (c === 'Sport' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700')

/** "Gratuit" ou "250 000 XOF" */
export const priceLabel = f =>
  f.free || !f.price ? 'Gratuit' : `${Number(f.price).toLocaleString('fr-FR')} ${f.currency || 'XOF'}`

/** "lundi 8 décembre 2026 à 18:00" */
export const formatDateTime = iso =>
  iso ? new Date(iso).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''

/** "lun. 8 déc. · 18:00" */
export const formatShortDateTime = iso => {
  if (!iso) return ''
  const d = new Date(iso)
  return `${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })} · ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
}

/** "1,2 Mo" */
export const formatSize = bytes =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo` : `${Math.max(1, Math.round(bytes / 1024))} Ko`
