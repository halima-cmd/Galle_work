import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { changePasswordRequest } from '../../api/auth'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { homeFor } from '../../config/roles'

const inputCls = 'w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

/** Choix d'un mot de passe personnel (obligatoire après un mot de passe provisoire donné par l'admin). */
export default function ChangerMotDePasse() {
  const { token, user, login } = useAuthStore()
  const navigate = useNavigate()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!token) return <Navigate to="/login" replace />
  const forced = !!user?.mustChangePassword

  const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const submit = async e => {
    e.preventDefault()
    setError('')
    if (form.next.length < 8) { setError('Le nouveau mot de passe doit contenir au moins 8 caractères.'); return }
    if (form.next !== form.confirm) { setError('Les deux nouveaux mots de passe ne sont pas identiques.'); return }
    setBusy(true)
    try {
      const res = await changePasswordRequest(form.current, form.next)
      login(res.user, res.token, res.role)
      navigate(homeFor(res.role), { replace: true, state: { passwordChanged: true } })
    } catch (err) {
      setError(Object.values(getFieldErrors(err))[0] || getErrorMessage(err, 'Le changement de mot de passe a échoué.'))
      setBusy(false)
    }
  }

  return (
    <div className="min-h-[80vh] bg-gray-50 flex items-center justify-center px-4 py-12">
      <form onSubmit={submit} className="w-full max-w-md bg-white rounded-2xl border border-gray-100 shadow-lg p-8 space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Choisissez votre mot de passe</h2>
          <p className="text-sm text-gray-500 mt-1">
            {forced
              ? `Bienvenue ${user.prenom} ! Votre compte a été créé avec un mot de passe provisoire. Remplacez-le par un mot de passe que vous seul connaissez.`
              : 'Modifiez le mot de passe de votre compte.'}
          </p>
        </div>

        <label className="block text-sm text-gray-700">
          {forced ? 'Mot de passe provisoire (reçu par email)' : 'Mot de passe actuel'}
          <input name="current" type={show ? 'text' : 'password'} value={form.current} onChange={change} required
            autoComplete="current-password" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm text-gray-700">
          Nouveau mot de passe (8 caractères minimum)
          <input name="next" type={show ? 'text' : 'password'} value={form.next} onChange={change} required minLength={8}
            autoComplete="new-password" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm text-gray-700">
          Confirmer le nouveau mot de passe
          <input name="confirm" type={show ? 'text' : 'password'} value={form.confirm} onChange={change} required
            autoComplete="new-password" className={`${inputCls} mt-1`} />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} className="accent-blue-600" />
          Afficher les mots de passe
        </label>

        {error && <p role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{error}</p>}

        <button type="submit" disabled={busy}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl disabled:opacity-60">
          {busy ? 'Enregistrement…' : 'Enregistrer et continuer'}
        </button>
      </form>
    </div>
  )
}
