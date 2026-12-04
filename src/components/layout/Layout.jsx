import { useLocation } from 'react-router-dom'
import Footer from './Footer'
import Navbar from './Navbar'

/** Pages de l'espace apprenant qui existent (les autres liens du menu n'ont pas encore de page). */
const LEARNER_PAGES = ['/apprenant', '/apprenant/formations', '/apprenant/documents', '/apprenant/certificats']

/** Back-office, espace professeur et espace apprenant : affichés sans le header ni le footer du site. */
const isBackOffice = pathname => pathname === '/admin' || pathname.startsWith('/admin/')
  || pathname === '/professeur' || pathname.startsWith('/professeur/')
  || LEARNER_PAGES.includes(pathname.replace(/\/+$/, '') || '/')

export default function Layout({ children }) {
  const { pathname } = useLocation()
  const bare = isBackOffice(pathname)

  return (
    <div className="min-h-screen flex flex-col">
      {!bare && <Navbar />}
      <main className="flex-1">
        {children}
      </main>
      {!bare && <Footer />}
    </div>
  )
}
