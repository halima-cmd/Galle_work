import api from './client'

// Back-office (ROLE_ADMIN requis côté back).

/** { utilisateurs, demandesEnAttente, paiementsValides, chiffreAffaires, devise, formationsSuivies, certificats } */
export const getAdminStats = () => api.get('/api/admin/stats').then(r => r.data)

/** [{ id, nomComplet, email, telephone, role, createdAt, google, formationsSuivies, paiementsValides, mustChangePassword, revokedAt }] */
export const getAdminUsers = () => api.get('/api/admin/users').then(r => r.data)

/** role : 'ROLE_USER' (apprenant) ou 'ROLE_PROFESSEUR'. → { user, temporaryPassword } (mot de passe montré une seule fois). */
export const createUser = ({ prenom, nom, email, telephone, role }) =>
  api.post('/api/admin/users', { prenom, nom, email, telephone, role }).then(r => r.data)

/** revoked : true = révoque l'accès (déconnexion immédiate), false = le rétablit. */
export const setUserAccess = (userId, revoked) =>
  api.patch(`/api/admin/users/${userId}/access`, { revoked }).then(r => r.data)

/** status : PENDING (défaut), PAID, FAILED, CANCELLED */
export const getAdminPayments = (status = 'PENDING') =>
  api.get('/api/admin/payments', { params: { status } }).then(r => r.data)

export const validatePayment = reference =>
  api.post(`/api/admin/payments/${encodeURIComponent(reference)}/validate`).then(r => r.data)

export const rejectPayment = (reference, note) =>
  api.post(`/api/admin/payments/${encodeURIComponent(reference)}/reject`, { note }).then(r => r.data)

// ───────────── Formations ─────────────

/** [{ id, type, title, category, price, currency, published, modulesCount, lessonsCount, enrollments, updatedAt }] */
export const getAdminFormations = () => api.get('/api/admin/formations').then(r => r.data)

/** Formation complète pour l'éditeur (modules, leçons avec contenu, témoignages…). */
export const getAdminFormation = id => api.get(`/api/admin/formations/${id}`).then(r => r.data)

export const createFormation = data => api.post('/api/admin/formations', data).then(r => r.data)

/** Remplace tout le contenu. Garder le `code` des leçons existantes préserve la progression des apprenants. */
export const updateFormation = (id, data) => api.put(`/api/admin/formations/${id}`, data).then(r => r.data)

export const setFormationPublished = (id, published) =>
  api.patch(`/api/admin/formations/${id}/published`, { published }).then(r => r.data)

/** Refusé (409) si des apprenants ont commencé ou payé la formation. */
export const deleteFormation = id => api.delete(`/api/admin/formations/${id}`)

// ───────────── Professeurs ─────────────

/** role : 'ROLE_USER' (apprenant) ou 'ROLE_PROFESSEUR'. */
export const changeUserRole = (userId, role) =>
  api.patch(`/api/admin/users/${userId}/role`, { role }).then(r => r.data)

/** [{ id, nomComplet, email, telephone, mustChangePassword, formations }] : comptes professeur. */
export const getTeachers = () => api.get('/api/admin/teachers').then(r => r.data)

/** { teacher: { id, nomComplet, email, telephone, mustChangePassword, formations [{ id, title, published }] }, temporaryPassword } */
export const createTeacher = ({ prenom, nom, email, telephone, formationIds }) =>
  api.post('/api/admin/teachers', { prenom, nom, email, telephone, formationIds }).then(r => r.data)

/** Remplace les formations du professeur. */
export const setTeacherFormations = (teacherId, formationIds) =>
  api.put(`/api/admin/teachers/${teacherId}/formations`, { formationIds }).then(r => r.data)

/** Nouveau mot de passe provisoire (envoyé par email et renvoyé une seule fois). */
export const resetTeacherPassword = teacherId =>
  api.post(`/api/admin/teachers/${teacherId}/reset-password`).then(r => r.data)
