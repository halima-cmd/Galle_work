import api from './client'

// Catalogue public (sans connexion).

/** [{ id, type: 'METIER'|'DECOUVERTE', title, category, level, price, currency, free, duration, imageUrl, description, modulesCount, lessonsCount }] */
export const getFormations = () => api.get('/api/formations').then(r => r.data)

/** Fiche : + objectives, trainer { name, role, bio, avatarUrl }, testimonials, modules [{ title, duration, lessons [{ id, title, type, duration }] }] */
export const getFormation = id => api.get(`/api/formations/${id}`).then(r => r.data)

/**
 * Contenu complet des leçons (connexion + accès requis ; 402 si payante non validée).
 * { id, title, imageUrl, description, modules [{ title, duration, lessons [{ id, title, type, duration, content, videoUrl }] }] }
 */
export const getFormationContent = id => api.get(`/api/me/formations/${id}/content`).then(r => r.data)
