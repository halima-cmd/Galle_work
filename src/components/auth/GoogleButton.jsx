import { useEffect, useRef, useState } from 'react'
import { homeFor } from '../../config/roles'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { googleLoginRequest } from '../../api/auth'
import { getErrorMessage } from '../../api/client'
import { GOOGLE_CLIENT_ID as CLIENT_ID } from '../../config/google'

const GSI_SRC = 'https://accounts.google.com/gsi/client'

// Le callback courant : Google n'accepte qu'un seul initialize() par page.
let currentCallback = null
let gsiPromise = null

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = GSI_SRC
      s.async = true
      s.defer = true
      s.onload = () => {
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: response => currentCallback?.(response),
          ux_mode: 'popup',
        })
        resolve()
      }
      s.onerror = () => { gsiPromise = null; reject(new Error('Script Google indisponible')) }
      document.head.appendChild(s)
    })
  }
  return gsiPromise
}

/**
 * Bouton officiel "Se connecter avec Google".
 * Récupère l'ID token Google, l'échange contre notre JWT via /api/auth/google,
 * puis connecte l'utilisateur et redirige.
 *
 * @param {'signin_with'|'signup_with'|'continue_with'} text  libellé du bouton
 * @param {(message: string) => void} onError                 affichage d'une erreur
 * @param {string} [redirectTo]                               page après connexion
 */
export default function GoogleButton({ text = 'continue_with', onError, redirectTo }) {
  const containerRef = useRef(null)
  const navigate = useNavigate()
  const login = useAuthStore(s => s.login)
  const [loading, setLoading] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    if (!CLIENT_ID) return
    let cancelled = false

    currentCallback = async ({ credential }) => {
      setLoading(true)
      try {
        const { user, token, role } = await googleLoginRequest(credential)
        login(user, token, role)
        navigate(redirectTo || homeFor(role), { replace: true })
      } catch (err) {
        onError?.(getErrorMessage(err, 'La connexion avec Google a échoué.'))
      } finally {
        setLoading(false)
      }
    }

    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current) return
        const width = Math.min(containerRef.current.offsetWidth || 400, 400)
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard', theme: 'outline', size: 'large', shape: 'rectangular',
          text, locale: 'fr', logo_alignment: 'center', width,
        })
      })
      .catch(() => !cancelled && setUnavailable(true))

    return () => { cancelled = true }
  }, [text, onError, redirectTo, login, navigate])

  if (!CLIENT_ID) return null

  if (unavailable) {
    return <p className="text-center text-xs text-gray-400">Connexion Google momentanément indisponible.</p>
  }

  return (
    <div className="relative">
      <div ref={containerRef} className={`w-full flex justify-center min-h-[44px] ${loading ? 'opacity-50 pointer-events-none' : ''}`} />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  )
}
