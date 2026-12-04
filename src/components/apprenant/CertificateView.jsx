import { formatDate } from '../../utils/format'

/**
 * Rendu visuel d'un certificat de réussite.
 * La classe "print-area" permet de n'imprimer que le certificat (voir index.css).
 */
export default function CertificateView({ nomComplet, formation, lessonsCount, completedAt, code }) {
  return (
    <div className="print-area bg-white aspect-[1.414/1] w-full p-[3%] text-gray-900">
      <div className="h-full border-[6px] border-double border-[#0d2045] rounded-lg flex flex-col items-center justify-between text-center px-[6%] py-[4%]">
        <div>
          <p className="text-[clamp(10px,1.6vw,14px)] tracking-[0.35em] uppercase text-blue-600 font-semibold">GalleWork Sports</p>
          <h2 className="mt-2 text-[clamp(20px,3.6vw,36px)] font-bold text-[#0d2045] text-center">Certificat de réussite</h2>
        </div>

        <div>
          <p className="text-[clamp(10px,1.4vw,14px)] text-gray-500">Ce certificat est décerné à</p>
          <p className="mt-1 text-[clamp(18px,3vw,30px)] font-semibold italic">{nomComplet}</p>
          <p className="mt-3 text-[clamp(10px,1.4vw,14px)] text-gray-500">pour avoir suivi avec succès la formation</p>
          <p className="mt-1 text-[clamp(14px,2.2vw,22px)] font-bold text-[#0d2045]">« {formation.title} »</p>
          <p className="mt-1 text-[clamp(9px,1.2vw,12px)] text-gray-500">
            {lessonsCount} leçons{formation.duration ? ` · ${formation.duration}` : ''}{formation.level ? ` · niveau ${formation.level}` : ''}
          </p>
        </div>

        <div className="w-full flex items-end justify-between text-[clamp(9px,1.2vw,12px)] text-gray-600">
          <div className="text-left">
            <p>Délivré le</p>
            <p className="font-semibold text-gray-900">{formatDate(completedAt)}</p>
          </div>
          <div />
          <div className="text-right">
            <p>Certificat n°</p>
            <p className="font-mono font-semibold text-gray-900">{code}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
