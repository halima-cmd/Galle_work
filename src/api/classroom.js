import api from './client'

// Côté apprenant : séances en visio et documents PDF des formations suivies.

/** { url } : salle Jitsi nominative (ouverte 15 min avant le début, jusqu'à la fin). */
export const learnerJoin = (formationId, moduleCode) =>
  api.post(`/api/me/formations/${formationId}/modules/${encodeURIComponent(moduleCode)}/join`).then(r => r.data)

/** Séances à venir ou en cours : [{ formationId, formationTitle, imageUrl, moduleCode, moduleIndex, moduleTitle, session }] */
export const getMySessions = () => api.get('/api/me/sessions').then(r => r.data)

/** [{ id, title, sizeBytes, uploadedAt, uploadedByName, formationId, formationTitle, moduleCode, moduleIndex, moduleTitle }] */
export const getMyDocuments = () => api.get('/api/me/documents').then(r => r.data)

/** Le PDF (Blob), avec le JWT : un simple lien ne transmettrait pas l'authentification. */
export const getDocumentBlob = documentId =>
  api.get(`/api/me/documents/${documentId}/file`, { responseType: 'blob' }).then(r => r.data)
