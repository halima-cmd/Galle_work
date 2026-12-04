import { useEffect, useState } from 'react'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { changeUserRole, getAdminUsers } from '../../api/admin'
import { getErrorMessage } from '../../api/client'
import { formatDate } from '../../utils/format'

export default function AdminUtilisateurs() {
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [notice, setNotice] = useState('')
  const [roleError, setRoleError] = useState('')

  const setRole = async (u, role) => {
    setNotice('')
    setRoleError('')
    try {
      const updated = await changeUserRole(u.id, role)
      setUsers(list => list.map(x => (x.id === u.id ? updated : x)))
      setNotice(role === 'ROLE_PROFESSEUR'
        ? `${u.nomComplet} est maintenant professeur. Affectez-lui ses formations dans « Professeurs ».`
        : `${u.nomComplet} est maintenant apprenant.`)
    } catch (err) {
      setRoleError(getErrorMessage(err, 'Le changement de rôle a échoué.'))
    }
  }

  const load = () => getAdminUsers().then(setUsers).catch(err => setError(getErrorMessage(err, 'Impossible de charger les utilisateurs.')))
  useEffect(() => { load() }, [])

  const term = q.trim().toLowerCase()
  const shown = (users || []).filter(u => !term ||
    [u.nomComplet, u.email, u.telephone].some(v => v?.toLowerCase().includes(term)))

  return (
    <AdminLayout title="Utilisateurs" subtitle={users ? `${users.length} compte(s)` : ''}>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Rechercher un nom, un email, un téléphone…"
        className="w-full max-w-md px-4 py-2 border border-gray-200 rounded-sm text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 bg-white" />

      {notice && <p role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">{notice}</p>}
      {roleError && <p role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">{roleError}</p>}
      <LoadState loading={users === null && !error} error={error} onRetry={() => { setError(''); load() }} />

      {users && (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Nom</th>
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Rôle</th>
                <th className="px-4 py-3 font-semibold">Inscrit le</th>
                <th className="px-4 py-3 font-semibold text-right">Formations</th>
                <th className="px-4 py-3 font-semibold text-right">Paiements validés</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {shown.map(u => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {u.nomComplet}
                    {u.google && <span className="ml-2 text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">Google</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    <div>{u.email}</div>
                    {u.telephone && <div className="text-xs text-gray-400">{u.telephone}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {u.role === 'ROLE_ADMIN' ? (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-700">Admin</span>
                    ) : (
                      <select value={u.role} onChange={e => setRole(u, e.target.value)} aria-label={`Rôle de ${u.nomComplet}`}
                        className={`text-xs font-semibold px-2 py-1 rounded-full border-0 outline-none cursor-pointer ${u.role === 'ROLE_PROFESSEUR' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-700'}`}>
                        <option value="ROLE_USER">Apprenant</option>
                        <option value="ROLE_PROFESSEUR">Professeur</option>
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{u.formationsSuivies}</td>
                  <td className="px-4 py-3 text-right text-gray-900">{u.paiementsValides}</td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">Aucun utilisateur ne correspond.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  )
}
