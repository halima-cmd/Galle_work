import { useCallback, useEffect, useMemo, useState } from 'react'
import { getMyEnrollments } from '../api/enrollments'
import { getErrorMessage } from '../api/client'

/**
 * Formations suivies par l'utilisateur connecté.
 * items : suivis triés par dernière activité, chacun avec `formation` ({ id, title, imageUrl, category, level, duration })
 * et `nextLesson` ({ id, title, moduleTitle } ou null), fournis par le back.
 */
export function useEnrollments() {
  const [data, setData] = useState(null) // null = chargement
  const [error, setError] = useState('')

  const fetchData = useCallback(() =>
    getMyEnrollments()
      .then(setData)
      .catch(err => setError(getErrorMessage(err, 'Impossible de charger vos formations.'))), [])

  useEffect(() => { fetchData() }, [fetchData])

  const retry = useCallback(() => { setError(''); fetchData() }, [fetchData])

  const items = useMemo(() => (data || []).filter(e => e.formation), [data])

  return {
    loading: data === null && !error,
    error,
    retry,
    items,
    enCours: items.filter(e => e.status === 'EN_COURS'),
    terminees: items.filter(e => e.status === 'TERMINEE'),
  }
}
