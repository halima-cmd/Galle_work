import api from './client'

// Suivi des formations de l'utilisateur connecté.
// Un suivi : { formationId, status: 'EN_COURS'|'TERMINEE', totalLessons, completedCount, progress,
//              completedLessons: [lessonId], enrolledAt, lastActivityAt, completedAt, certificateCode,
//              formation: { id, title, imageUrl, category, level, duration, published }, nextLesson: { id, title, moduleTitle } | null }

export const getMyEnrollments = () =>
  api.get('/api/me/enrollments').then(r => r.data)

/**
 * Commence une formation (sans effet si déjà commencée) et renvoie son suivi.
 * Formation payante non réglée : erreur 402.
 */
export const startFormation = formationId =>
  api.post('/api/me/enrollments', { formationId }).then(r => r.data)

export const completeLesson = (formationId, lessonId) =>
  api.put(`/api/me/enrollments/${formationId}/lessons/${encodeURIComponent(lessonId)}`).then(r => r.data)
