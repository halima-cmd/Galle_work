import { useEffect, useState } from 'react'

/** Heure courante (ms), rafraîchie toutes les `intervalMs` : pour les boutons qui s'activent à l'heure d'une séance. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}
