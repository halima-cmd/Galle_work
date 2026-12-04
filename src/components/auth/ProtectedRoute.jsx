import { Navigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

/**
 * Protège une page : redirige vers /login si non connecté,
 * vers l'accueil si le rôle n'est pas autorisé,
 * vers le changement de mot de passe tant que le mot de passe est provisoire.
 */
export default function ProtectedRoute({ roles, children }) {
  const { token, role, user } = useAuthStore()
  const location = useLocation()

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (user?.mustChangePassword) return <Navigate to="/changer-mot-de-passe" replace />
  if (roles && !roles.includes(role)) return <Navigate to="/" replace />
  return children
}
