import { useState } from "react";

/** Question / réponse dépliable (prévu pour la FAQ de FormationDetail). item = { q, a } */
export default function FaqItem({ item }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left"
      >
        <span className="font-medium text-gray-900 text-sm">{item.q}</span>
        <span className="text-gray-400 ml-4 flex-shrink-0">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50">
          <p className="text-sm text-gray-600 leading-relaxed">{item.a}</p>
        </div>
      )}
    </div>
  );
}
