import axios from 'axios'
import { useAuthStore } from '../store/authStore'

// Instance axios unique pour tous les appels au back Spring Boot.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
})

// Ajoute le JWT à chaque requête si l'utilisateur est connecté.
api.interceptors.request.use(config => {
  const { token } = useAuthStore.getState()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Token expiré ou invalide : on déconnecte et on renvoie vers /login.
api.interceptors.response.use(
  response => response,
  error => {
    const hadToken = Boolean(error.config?.headers?.Authorization)
    if (error.response?.status === 401 && hadToken) {
      useAuthStore.getState().logout()
      if (window.location.pathname !== '/login') window.location.assign('/login')
    }
    return Promise.reject(error)
  },
)

/** Message lisible à partir d'une erreur axios (format ApiError du back). */
export function getErrorMessage(error, fallback = 'Une erreur est survenue.') {
  if (!error.response) return 'Impossible de joindre le serveur. Réessayez plus tard.'
  return error.response.data?.message || fallback
}

/** Erreurs par champ renvoyées par le back ({ champ: message }). */
export function getFieldErrors(error) {
  return error.response?.data?.errors || {}
}

export default api
