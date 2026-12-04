import { getDocumentBlob, learnerJoin } from '../api/classroom'
import { teacherJoin } from '../api/teacher'
import { getErrorMessage } from '../api/client'

/** Les apprenants entrent 15 min avant le début (même règle que le back). */
const EARLY_MS = 15 * 60 * 1000

/** Statut d'une séance calculé côté navigateur (fiche publique) : UPCOMING | OPEN | ENDED. */
export function sessionStatus(startsAt, durationMinutes, now = Date.now()) {
  const start = new Date(startsAt).getTime()
  const end = start + durationMinutes * 60 * 1000
  if (now < start - EARLY_MS) return 'UPCOMING'
  if (now > end) return 'ENDED'
  return 'OPEN'
}

/** "En direct" si commencée, "Commence bientôt" dans les 15 min avant. */
export const liveLabel = startsAt => (Date.now() >= new Date(startsAt).getTime() ? 'En direct' : 'Commence bientôt')

/**
 * Ouvre une URL obtenue de façon asynchrone dans un nouvel onglet.
 * L'onglet est ouvert tout de suite (pendant le clic) pour ne pas être bloqué par le navigateur,
 * puis redirigé une fois l'URL connue. Renvoie un message d'erreur, ou '' si tout va bien.
 */
async function openInNewTab(getUrl, fallbackError) {
  const tab = window.open('', '_blank')
  try {
    const url = await getUrl()
    if (tab) tab.location.href = url
    else window.location.href = url
    return ''
  } catch (err) {
    tab?.close()
    return getErrorMessage(err, fallbackError)
  }
}

/** Rejoindre la séance en visio d'un module (Jitsi, nom pré-rempli, entrée directe). */
export const joinSession = (formationId, moduleCode, asTeacher = false) =>
  openInNewTab(async () => (await (asTeacher ? teacherJoin : learnerJoin)(formationId, moduleCode)).url,
    "Impossible d'ouvrir la séance.")

/** Ouvre un PDF dans un nouvel onglet (téléchargé avec le JWT). */
export const openDocument = documentId =>
  openInNewTab(async () => URL.createObjectURL(await getDocumentBlob(documentId)), "Impossible d'ouvrir le document.")

/** Télécharge un PDF sous son titre. */
export async function downloadDocument(documentId, title) {
  try {
    const url = URL.createObjectURL(await getDocumentBlob(documentId))
    const a = document.createElement('a')
    a.href = url
    a.download = `${title}.pdf`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return ''
  } catch (err) {
    return getErrorMessage(err, 'Le téléchargement a échoué.')
  }
}
