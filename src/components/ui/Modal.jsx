import { useEffect, useRef } from 'react'

/**
 * Fenêtre modale accessible : fond assombri, fermeture par Échap ou clic à l'extérieur,
 * focus placé dans la fenêtre à l'ouverture et rendu à l'élément d'origine à la fermeture.
 */
export default function Modal({ title, onClose, children, size = 'md' }) {
  const panel = useRef(null)
  // onClose change à chaque rendu du parent : on garde la dernière version sans relancer l'effet (qui redonnerait le focus).
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])

  useEffect(() => {
    const previous = document.activeElement
    const first = panel.current?.querySelector('input, select, textarea, button:not([data-close])')
    ;(first || panel.current)?.focus()
    const onKey = e => { if (e.key === 'Escape') close.current() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-gray-900/40" onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby="modal-title" tabIndex={-1}
        className={`relative w-full ${size === 'sm' ? 'sm:max-w-md' : 'sm:max-w-lg'} bg-white rounded-t-2xl sm:rounded-2xl shadow-xl
          max-h-[92vh] overflow-y-auto outline-none`}>
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
          <h2 id="modal-title" className="text-lg font-bold text-gray-900">{title}</h2>
          <button type="button" data-close onClick={onClose} aria-label="Fermer"
            className="-mr-2 -mt-1 w-9 h-9 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 text-xl leading-none">
            ×
          </button>
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  )
}
