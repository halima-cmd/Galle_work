/**
 * Lecteur à utiliser pour un lien vidéo saisi dans le back-office.
 * - YouTube / Vimeo -> { kind: 'iframe', src } (URL d'intégration reconstruite à partir de l'identifiant seul)
 * - fichier .mp4 / .webm / .ogg -> { kind: 'file', src }
 * - autre lien https -> { kind: 'link', src }
 * - lien invalide -> null
 */
export function videoEmbed(url) {
  let u
  try {
    u = new URL(url)
  } catch {
    return null
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
  const host = u.hostname.replace(/^www\.|^m\./, '')

  let yt = null
  if (host === 'youtu.be') yt = u.pathname.slice(1)
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    yt = u.searchParams.get('v') || u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1]
  }
  if (yt && /^[\w-]{6,20}$/.test(yt)) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt}` }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = u.pathname.match(/(\d{6,12})/)?.[1]
    if (id) return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` }
  }

  if (/\.(mp4|webm|ogg)$/i.test(u.pathname)) return { kind: 'file', src: u.href }
  return { kind: 'link', src: u.href }
}
