import { useState } from 'react'
import { homeFor } from '../../config/roles'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { loginRequest } from '../../api/auth'
import { getErrorMessage } from '../../api/client'
import GoogleButton from '../../components/auth/GoogleButton'
import { isGoogleConfigured } from '../../config/google'
import EyeIcon from '../../components/ui/EyeIcon'
import logo from '../../assets/images/logoG.svg'

export default function Login() {
  const navigate  = useNavigate()
  const location  = useLocation()
  const login     = useAuthStore(s => s.login)

  // Arrivée depuis l'inscription : message de succès + email pré-rempli
  const registered = location.state?.registered ? location.state : null

  const [form, setForm]         = useState({ email: registered?.email || '', password: '', remember: false })
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState('')

  const handleChange = e => {
    const { name, value, type, checked } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { user, token, role } = await loginRequest(form.email, form.password)
      login(user, token, role)
      if (user.mustChangePassword) navigate('/changer-mot-de-passe', { replace: true })
      else navigate(location.state?.from || homeFor(role), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Email ou mot de passe incorrect.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex">

      {/* ── CÔTÉ GAUCHE — fond bleu marine ── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[45%] p-12 relative overflow-hidden"
        style={{ background: 'linear-gradient(145deg, #0a1628 0%, #0d2045 50%, #0a1e5e 100%)' }}
      >
        {/* Cercles décoratifs */}
        <div className="absolute top-[-80px] left-[-80px] w-80 h-80 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #3b82f6, transparent)' }} />
        <div className="absolute bottom-[-60px] right-[-60px] w-96 h-96 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #1d4ed8, transparent)' }} />
        <div className="absolute bottom-40 left-[-40px] w-60 h-60 rounded-full opacity-5"
          style={{ background: 'radial-gradient(circle, #60a5fa, transparent)' }} />

        {/* Logo + nom */}
        <div className="relative z-10">
          
   
        </div>

        {/* Features bas */}
     
      </div>

      {/* ── CÔTÉ DROIT — formulaire ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-white">
        <div className="w-full max-w-md">

          {/* Logo mobile */}
          <div className="lg:hidden flex justify-center mb-8">
            <img src={logo} alt="GalleWork" className="h-12 w-auto" />
          </div>

          {/* <h2 className="text-4xl font-bold text-gray-900 text-center">Connexion</h2> */}
          <p className="text-gray-500 text-sm mb-4 leading-relaxed">
            Connectez-vous à votre compte pour accéder<br />à vos cours et contenus exclusifs.
          </p>

          {/* Compte créé */}
          {registered && !error && (
            <div role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl mb-5">
              {registered.message || 'Votre compte a été créé avec succès.'}
              <br />Connectez-vous avec votre email et votre mot de passe.
            </div>
          )}

          {/* Erreur */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl mb-5 flex items-center gap-2">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email */}
            <div className="relative">

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Adresse e-mail"
                required
                className="w-full pl-4 pr-4 py-2 border border-gray-200 rounded-sm text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </div>

            {/* Mot de passe */}
            <div className="relative">

              <input
                type={showPwd ? 'text' : 'password'}
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Mot de passe"
                required
                className="w-full pl-4 pr-12 py-2 border border-gray-200 rounded-sm text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                aria-label={showPwd ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <EyeIcon open={showPwd} />
              </button>
            </div>

            {/* Remember + Forgot */}
            <div className="flex items-center justify-between">
              {/* <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="remember"
                  checked={form.remember}
                  onChange={handleChange}
                  className="w-4 h-4 accent-blue-600 rounded"
                />
                <span className="text-sm text-gray-600">Se souvenir de moi</span>
              </label> */}
              <button type="button" className="text-blue-600 text-sm hover:underline">
                Mot de passe oublié ?
              </button>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 rounded-xl transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Connexion...
                </>
              ) : 'Se connecter'}
            </button>
          </form>

          {/* Google */}
          {isGoogleConfigured && (
            <>
              <div className="flex items-center gap-3 my-5">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-gray-400 text-xs">ou</span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
              <GoogleButton text="signin_with" onError={setError} redirectTo={location.state?.from} />
            </>
          )}

          {/* Inscription */}
          <p className="text-center text-sm text-gray-500 mt-6">
            Vous n'avez pas de compte ?{' '}
            <Link to="/inscription" className="text-blue-600 font-semibold hover:underline">
              S'inscrire
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}