import { Link } from 'react-router-dom'
import { actualitesData } from '../../../../data/actualites'

export default function Actualites() {
  return (
    <div className=" max-w-7xl w-[90vw] mx-auto min-h-screen bg-gray-50">

      {/* Header */}
      <div className="bg-white border-b border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-4xl font-bold text-gray-900 mb-2">Actualités</h2>
          <p className="text-gray-500 text-sm">Restez informé des dernières tendances du sport et de l'eSport</p>
        </div>
      </div>

      {/* Grid */}
      <div className="px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {actualitesData.map(a => (
            <Link
              key={a.id}
              to={`/actualites/${a.id}`}
              className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all duration-300 group"
            >
              <div className="relative overflow-hidden">
                <img
                  src={a.image}
                  alt={a.title}
                  className="w-full h-52 object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute top-4 left-4 px-3 py-1 bg-blue-600 text-white text-xs font-semibold rounded-full">
                  {a.category}
                </span>
              </div>
              <div className="p-6">
                <div className="flex items-center gap-3 mb-3">
                  <img src={a.author.avatar} alt={a.author.name} className="w-7 h-7 rounded-full object-cover" />
                  <span className="text-xs text-gray-500">{a.author.name}</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-xs text-gray-400">{a.readTime} de lecture</span>
                </div>
                <p className="text-xs text-gray-400 mb-2">{a.date}</p>
                <h3 className="font-bold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                  {a.title}
                </h3>
                <p className="text-gray-500 text-sm leading-relaxed line-clamp-3">{a.excerpt}</p>
                <span className="inline-block mt-4 text-blue-600 text-sm font-medium group-hover:underline">
                  Lire l'article →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}