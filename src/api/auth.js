import api from './client'

// Réponse : { token, role, expiresInMs, user: { id, prenom, nom, nomComplet, email, telephone, role, mustChangePassword } }
export const loginRequest = (email, password) =>
  api.post('/api/auth/login', { email, password }).then(r => r.data)

export const registerRequest = ({ prenom, nom, email, telephone, password }) =>
  api.post('/api/auth/register', { prenom, nom, email, telephone, password }).then(r => r.data)

// credential = ID token renvoyé par le bouton Google
export const googleLoginRequest = credential =>
  api.post('/api/auth/google', { credential }).then(r => r.data)

export const meRequest = () => api.get('/api/auth/me').then(r => r.data)

/** Renvoie une nouvelle réponse de connexion (mustChangePassword = false). */
export const changePasswordRequest = (currentPassword, newPassword) =>
  api.post('/api/auth/password', { currentPassword, newPassword }).then(r => r.data)
