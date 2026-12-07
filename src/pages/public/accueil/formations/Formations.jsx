import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getFormations } from "../../../../api/formations";
import { getErrorMessage } from "../../../../api/client";
import { useAuthStore } from "../../../../store/authStore";
import { priceLabel } from "../../../../utils/format";

export default function Formations() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => Boolean(s.token));

  const [activeTab, setActiveTab] = useState("DECOUVERTE");
  const [all, setAll] = useState(null); // null = chargement
  const [error, setError] = useState("");

  const load = useCallback(() =>
    getFormations()
      .then(setAll)
      .catch((err) => setError(getErrorMessage(err, "Impossible de charger les formations."))), []);
  useEffect(() => { load(); }, [load]);

  const formations = (all || []).filter((f) => f.type === activeTab);

  // Les cartes occupent toute la largeur quel que soit leur nombre (4 par ligne au maximum) :
  // avec 2 ou 3 formations, pas de colonne vide à droite. Classes écrites en entier pour Tailwind.
  const gridCols = {
    1: "grid-cols-1 max-w-xl",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  }[formations.length] || "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
  // Cartes plus larges (1 ou 2 formations) : image un peu plus haute pour garder les proportions.
  const imgH = formations.length <= 2 ? "h-52 lg:h-64" : "h-52";

  const handleDetails = (f) => {
    const target = `/formations/${f.id}`;
    // Formations métier réservées aux utilisateurs connectés :
    // un visiteur passe par la connexion puis revient directement sur la formation choisie.
    if (f.type === "METIER" && !isAuthenticated) {
      navigate("/login", { state: { from: target } });
      return;
    }
    navigate(target);
  };

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl w-[90vw] mx-auto">

        {/* HEADER */}
        <div className="text-left mb-10">
          <h2 className="text-4xl font-bold text-gray-900 mb-3">
            Nos Formations
          </h2>
          <p className="text-gray-600 max-w-2xl">
            Choisissez entre des formations professionnelles pour apprendre
            un métier ou des contenus gratuits pour découvrir un sujet.
          </p>
        </div>

        {/* TABS */}
        <div className="flex mb-10">
          <div className=" rounded-xl p-1">
            {[
              ["DECOUVERTE", "Découvrir un sujet"],
              ["METIER", "Apprendre un métier"],
            ].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`px-6 py-3 rounded-lg font-medium transition ${
                  activeTab === key
                    ? "bg-blue-600 text-white"
                    : "text-gray-600 hover:text-blue-600"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="bg-white border border-red-100 rounded-2xl p-8 text-center">
            <p className="text-red-600 text-sm">{error}</p>
            <button onClick={() => { setError(""); load(); }} className="mt-3 text-blue-600 text-sm font-semibold hover:underline">Réessayer</button>
          </div>
        )}

        {!error && all === null && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6" aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-gray-100 h-96 animate-pulse" />
            ))}
          </div>
        )}

        {!error && all !== null && formations.length === 0 && (
          <p className="bg-white border border-gray-100 rounded-2xl p-8 text-center text-gray-500 text-sm">
            Aucune formation dans cette catégorie pour le moment.
          </p>
        )}

        {/* GRID */}
        <div className={`grid ${gridCols} gap-6`}>
          {formations.map((f) => (
            <div
              key={f.id}
              onClick={() => handleDetails(f)}
              className="bg-white rounded-2xl overflow-hidden border border-gray-100 cursor-pointer group hover:border-blue-500 hover:shadow-lg transition-all duration-300"
            >
              <div className="relative overflow-hidden">
                {f.imageUrl ? (
                  <img
                    src={f.imageUrl}
                    alt={f.title}
                    className={`w-full ${imgH} object-cover group-hover:scale-105 transition-transform duration-500`}
                  />
                ) : (
                  <div className={`w-full ${imgH} bg-gradient-to-br from-blue-600 to-[#0d2045]`} />
                )}
                <div className="absolute inset-0 bg-black/10" />
                {f.category && (
                  <span
                    className={`absolute top-4 left-4 px-4 py-1 rounded-full text-xs font-semibold text-white ${
                      f.category === "Sport" ? "bg-blue-600" : "bg-purple-600"
                    }`}
                  >
                    {f.category}
                  </span>
                )}
              </div>

              <div className="p-5">
                <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-2">
                  {f.title}
                </h3>
                <p className="text-sm text-gray-600 line-clamp-3 mb-4">
                  {f.description}
                </p>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm text-gray-500">{f.level}</span>
                  {f.duration && <span className="text-sm text-gray-500">{f.duration}</span>}
                </div>
                <div className="flex items-center justify-between">
                  <span className={`font-bold text-lg ${f.free ? "text-green-600" : "text-blue-600"}`}>
                    {priceLabel(f)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
