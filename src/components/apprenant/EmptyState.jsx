import { Link } from 'react-router-dom'

/** Bloc "rien à afficher" avec une action principale. */
export default function EmptyState({ title, text, actionLabel, actionTo }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
      <h2 className="text-xl font-bold text-gray-900 text-center">{title}</h2>
      <p className="text-gray-500 text-sm mt-2 max-w-md mx-auto">{text}</p>
      {actionTo && (
        <Link to={actionTo}
          className="inline-block mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors">
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
