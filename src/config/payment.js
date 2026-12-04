// Paiement en ligne simulé (désactivé pour l'instant, conservé pour le futur prestataire).
export const PAYMENT_METHODS = [
  { code: 'WAVE',         label: 'Wave' },
  { code: 'ORANGE_MONEY', label: 'Orange Money' },
  { code: 'FREE_MONEY',   label: 'Free Money' },
  { code: 'CARTE',        label: 'Carte bancaire' },
]

// Paiement hors plateforme : moyens déclarables par l'apprenant (codes identiques côté back).
export const MANUAL_PAYMENT_METHODS = [
  { code: 'WAVE',         label: 'Wave' },
  { code: 'ORANGE_MONEY', label: 'Orange Money' },
  { code: 'FREE_MONEY',   label: 'Free Money' },
  { code: 'VIREMENT',     label: 'Virement bancaire' },
  { code: 'ESPECES',      label: 'Espèces' },
  { code: 'AUTRE',        label: 'Autre' },
]

// Instructions affichées à l'apprenant avant de déclarer son paiement.
// VITE_PAYMENT_INSTRUCTIONS (ex. "Wave au 77 000 00 00, au nom de GalleWork Sports") dans .env.local
export const PAYMENT_INSTRUCTIONS =
  import.meta.env.VITE_PAYMENT_INSTRUCTIONS ||
  "Contactez l'équipe GalleWork Sports pour obtenir les coordonnées de paiement."

export const methodLabel = code =>
  [...MANUAL_PAYMENT_METHODS, ...PAYMENT_METHODS].find(m => m.code === code)?.label || code || '—'

/** 250000, 'XOF' -> "250 000 XOF" */
export const formatPrice = (amount, currency = 'XOF') =>
  `${Number(amount).toLocaleString('fr-FR')} ${currency}`
