import api from './client'

// Espace professeur (ROLE_PROFESSEUR, ou ROLE_ADMIN pour toutes les formations).

/** [{ id, title, imageUrl, category, published, modulesCount, scheduledCount, documentsCount, participants, nextSession }] */
export const getTeacherFormations = () => api.get('/api/teacher/formations').then(r => r.data)

/** { id, title, imageUrl, published, modules [{ code, index, title, duration, session, documents }], participants [...] } */
export const getTeacherFormation = id => api.get(`/api/teacher/formations/${id}`).then(r => r.data)

/** startsAt : ISO (UTC) ; durationMinutes : 15 à 480. Renvoie le module mis à jour. */
export const scheduleSession = (formationId, moduleCode, startsAt, durationMinutes) =>
  api.put(`/api/teacher/formations/${formationId}/modules/${encodeURIComponent(moduleCode)}/session`, { startsAt, durationMinutes })
    .then(r => r.data)

export const cancelSession = (formationId, moduleCode) =>
  api.delete(`/api/teacher/formations/${formationId}/modules/${encodeURIComponent(moduleCode)}/session`).then(r => r.data)

/** { url } : salle Jitsi au nom du professeur (ouverte 1 h avant, jusqu'à 1 h après la fin). */
export const teacherJoin = (formationId, moduleCode) =>
  api.post(`/api/teacher/formations/${formationId}/modules/${encodeURIComponent(moduleCode)}/join`).then(r => r.data)

export const uploadDocument = (formationId, moduleCode, file, title, onProgress) => {
  const data = new FormData()
  data.append('file', file)
  if (title) data.append('title', title)
  return api.post(`/api/teacher/formations/${formationId}/modules/${encodeURIComponent(moduleCode)}/documents`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress?.(e.total ? Math.round((e.loaded * 100) / e.total) : 0),
  }).then(r => r.data)
}

export const deleteDocument = documentId => api.delete(`/api/teacher/documents/${documentId}`)
