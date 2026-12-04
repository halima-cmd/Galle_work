import AdminLayout from './AdminLayout'
import { useAuthStore } from '../../store/authStore'

const teacherLinks = [
  { label: 'Mes formations', path: '/professeur' },
]

/** Espace professeur : même cadre que le back-office. Un admin y garde le menu du back-office. */
export default function TeacherLayout(props) {
  const role = useAuthStore(s => s.role)
  if (role === 'ROLE_ADMIN') return <AdminLayout {...props} />
  return <AdminLayout {...props} nav={teacherLinks} label="Espace professeur" />
}
