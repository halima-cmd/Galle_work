/** Indicateur de chargement ou message d'erreur avec "Réessayer". Ne rend rien sinon. */
export default function LoadState({ loading, error, onRetry }) {
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-xl flex items-center justify-between gap-3">
        <span>{error}</span>
        <button onClick={onRetry} className="font-semibold hover:underline">Réessayer</button>
      </div>
    )
  }
  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
  return null
}
