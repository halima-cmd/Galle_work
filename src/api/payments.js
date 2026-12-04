import api from './client'

/** { formationId, price, currency, free, paid, canAccess } */
export const getAccess = formationId =>
  api.get(`/api/me/formations/${formationId}/access`).then(r => r.data)

/** Paiement hors plateforme : déclare avoir payé ; la demande attend la validation d'un admin. */
export const declarePayment = (formationId, method, externalReference) =>
  api.post('/api/me/payments/declare', { formationId, method, externalReference, confirmed: true }).then(r => r.data)

/** Paiement en ligne (désactivé tant qu'aucun prestataire n'est branché) : { reference, amount, currency, checkoutUrl } */
export const createPayment = formationId =>
  api.post('/api/me/payments', { formationId }).then(r => r.data)

/** { reference, formationId, formationTitle, amount, currency, status, provider, method, createdAt, paidAt } */
export const getPayment = reference =>
  api.get(`/api/me/payments/${encodeURIComponent(reference)}`).then(r => r.data)

export const getMyPayments = () => api.get('/api/me/payments').then(r => r.data)

/** Simulation uniquement : remplace la confirmation du prestataire. */
export const confirmSimulatedPayment = (reference, method, success) =>
  api.post(`/api/payments/simulation/${encodeURIComponent(reference)}/confirm`, { method, success }).then(r => r.data)
