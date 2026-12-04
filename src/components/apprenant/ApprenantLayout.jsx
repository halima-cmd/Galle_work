import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'

const sidebarLinks = [
  { label: 'Tableau de bord', path: '/apprenant' },
  { label: 'Mes formations',  path: '/apprenant/formations' },
  { label: 'Mes documents',   path: '/apprenant/documents' },
  { label: 'Mon profil',      path: '/apprenant/profil' },
  { label: 'Certificats',     path: '/apprenant/certificats' },
  { label: 'Paramètres',      path: '/apprenant/parametres' },
]

/** Cadre commun de l'espace apprenant : barre latérale + barre du haut. */
export default function ApprenantLayout({ title, subtitle, children }) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = () => { logout(); navigate('/') }

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── SIDEBAR ── */}
      <aside className={`
        fixed lg:sticky lg:top-0 lg:h-screen inset-y-0 left-0 z-40 w-64 flex-shrink-0 bg-white border-r border-gray-100 flex flex-col
        transform transition-transform duration-300
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="p-6 border-b border-gray-100">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-gray-900">Galle</span>
            <span className="text-xl font-bold text-blue-600">Work</span>
          </Link>
          <p className="text-xs text-gray-400 mt-0.5">Espace apprenant</p>
        </div>

        {/* User */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              {user?.prenom?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 text-sm truncate">{user?.nomComplet || 'Apprenant'}</p>
              <p className="text-xs text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {sidebarLinks.map(l => {
            const active = pathname === l.path
            return (
              <Link key={l.path} to={l.path} onClick={() => setSidebarOpen(false)}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span>{l.label}</span>
              </Link>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="p-4 border-t border-gray-100 space-y-1">
          <Link to="/" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all">
            Voir le site
          </Link>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition-all">
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── CONTENU PRINCIPAL ── */}
      <main className="flex-1 min-w-0">

        {/* Topbar */}
        <div className="bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-4">
            <button className="lg:hidden text-gray-700 text-xl" onClick={() => setSidebarOpen(true)}>☰</button>
            <div>
              <h1 className="font-bold text-gray-900">{title}</h1>
              {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
            </div>
          </div>
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
            {user?.prenom?.charAt(0) || 'U'}
          </div>
        </div>

        <div className="p-6 space-y-8 max-w-5xl">
          {children}
        </div>
      </main>
    </div>
  )
}
