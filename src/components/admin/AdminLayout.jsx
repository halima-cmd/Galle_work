import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const links = [
  { label: 'Tableau de bord',     path: '/admin' },
  { label: 'Paiements à valider', path: '/admin/paiements' },
  { label: 'Utilisateurs',        path: '/admin/utilisateurs' },
  { label: 'Professeurs',         path: '/admin/professeurs' },
  { label: 'Formations',          path: '/admin/formations' },
  { label: 'Séances et PDF',      path: '/professeur' },
  { label: 'Certificats',         path: '/admin/certificats', soon: true },
]

/**
 * Cadre du back-office : barre latérale + barre du haut.
 * nav / label : liens et sous-titre de la barre latérale (par défaut ceux de l'admin ; l'espace professeur fournit les siens).
 */
export default function AdminLayout({ title, subtitle, children, nav = links, label = 'Back-office' }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <aside className={`fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 w-64 flex-shrink-0 bg-[#0d2045] text-white flex flex-col
        transform transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 border-b border-white/10">
          <Link to="/" className="text-xl font-bold">Galle<span className="text-blue-400">Work</span></Link>
          <p className="text-xs text-blue-200 mt-0.5">{label}</p>
        </div>

        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold text-sm">
            {user?.prenom?.charAt(0) || 'A'}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate">{user?.nomComplet || 'Administrateur'}</p>
            <p className="text-xs text-blue-200 truncate">{user?.email}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {nav.map(l => {
            const active = l.exact || l.path === '/admin' ? pathname === l.path : pathname.startsWith(l.path)
            return l.soon ? (
            <span key={l.path} className="flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-blue-200/50 cursor-not-allowed">
              {l.label}<span className="text-[10px] uppercase bg-white/10 px-1.5 py-0.5 rounded">bientôt</span>
            </span>
          ) : (
            <Link key={l.path} to={l.path} onClick={() => setOpen(false)}
              aria-current={active ? 'page' : undefined}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10'
              }`}>
              {l.label}
            </Link>
          )})}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-1">
          <Link to="/" className="block px-3 py-2.5 rounded-xl text-sm font-medium text-blue-100 hover:bg-white/10">
            Voir le site
          </Link>
          <button onClick={() => { logout(); navigate('/') }}
            className="w-full text-left px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-white/10">
            Déconnexion
          </button>
        </div>
      </aside>

      {open && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setOpen(false)} />}

      <main className="flex-1 min-w-0">
        {/* Pas de header du site ici (cf. Layout) : la barre de titre reste collée en haut au défilement. */}
        <div className="sticky top-0 z-20 bg-white border-b border-gray-100 px-6 py-4 flex items-center gap-4">
          <button className="lg:hidden text-gray-700 text-xl" onClick={() => setOpen(true)}>☰</button>
          <div>
            <h1 className="font-bold text-gray-900">{title}</h1>
            {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
          </div>
        </div>
        <div className="p-6 space-y-6 max-w-6xl">{children}</div>
      </main>
    </div>
  )
}
