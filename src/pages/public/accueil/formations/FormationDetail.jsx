import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getFormation } from "../../../../api/formations";
import { getErrorMessage } from "../../../../api/client";
import { formatShortDateTime, priceLabel } from "../../../../utils/format";
import FormationAccessButton from "../../../../components/formation/FormationAccessButton";

/* ---------------- STAR RATING ---------------- */
function Stars({ count }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={i <= count ? "text-yellow-400" : "text-gray-300"}
        >
          ★
        </span>
      ))}
    </div>
  );
}

/* ---------------- PROGRAM ITEM ---------------- */
function ProgramItem({ module, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const count = module.lessons?.length || 0;

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors text-left"
      >
        <div>
          <p className="font-semibold text-gray-900 text-sm">{module.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {module.duration ? `${module.duration} · ` : ""}{count} leçon{count > 1 ? "s" : ""}
            {module.sessionStartsAt && <span className="text-blue-600"> · séance en visio le {formatShortDateTime(module.sessionStartsAt)}</span>}
          </p>
        </div>
        <span className="text-gray-400 text-lg">{open ? "▲" : "▼"}</span>
      </button>

      {open && count > 0 && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50">
          {module.lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="flex items-center gap-3 py-2 border-b border-gray-100 last:border-0"
            >
              <span className="text-sm text-gray-700 flex-1">{lesson.title}</span>
              {lesson.duration && <span className="text-xs text-gray-400">{lesson.duration}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- PAGE DETAIL ---------------- */
export default function FormationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const validId = Boolean(id) && /^\d+$/.test(id);

  // Résultat du chargement pour un id donné : { id, status: ok | notfound | error, formation, error }
  const [result, setResult] = useState(null);
  const current = result?.id === id ? result : null;
  const status = current?.status || "loading";
  const formation = current?.formation;
  const error = current?.error;

  useEffect(() => {
    if (!validId) return;
    let cancelled = false;
    getFormation(id)
      .then((f) => { if (!cancelled) setResult({ id, status: "ok", formation: f }); })
      .catch((err) => {
        if (cancelled) return;
        if (err.response?.status === 404) setResult({ id, status: "notfound" });
        else setResult({ id, status: "error", error: getErrorMessage(err, "Impossible de charger la formation.") });
      });
    return () => { cancelled = true; };
  }, [id, validId]);

  if (!validId || status === "notfound") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-2xl font-bold text-gray-700">
          Formation introuvable
        </p>
        <button
          onClick={() => navigate("/formations")}
          className="bg-blue-600 text-white px-6 py-2 rounded-full hover:bg-blue-700"
        >
          Retour aux formations
        </button>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-red-600">{error}</p>
        <button onClick={() => window.location.reload()} className="text-blue-600 hover:underline">Réessayer</button>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">

      {/* HERO */}
      <div
        className="relative h-64 md:h-80 bg-cover bg-center bg-[#0d2045]"
        style={formation.imageUrl ? { backgroundImage: `url('${formation.imageUrl}')` } : undefined}
      >
        <div className="absolute inset-0 bg-black/55" />
        <div className="relative max-w-7xl w-[90vw] mx-auto px-6 h-full flex flex-col justify-end pb-8">

          <button
            onClick={() => navigate("/formations")}
            className="absolute top-6 left-6 text-white/80 hover:text-white text-sm"
          >
            ← Retour aux formations
          </button>

          {formation.category && (
            <span className="px-4 py-1 rounded-full text-xs font-semibold text-white bg-blue-600 w-fit mb-3">
              {formation.category}
            </span>
          )}

          <h1 className="text-3xl font-bold text-white">
            {formation.title}
          </h1>
        </div>
      </div>

      {/* BODY */}
      <div className="max-w-7xl w-[90vw] mx-auto px-6 py-10 flex flex-col lg:flex-row gap-10">

        {/* LEFT COLUMN */}
        <div className="flex-1">

          {/* OVERVIEW */}
          <section className="mb-10">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Vue d'ensemble</h2>
            <p className="text-gray-600 whitespace-pre-line">
              {formation.description}
            </p>
          </section>

          {/* OBJECTIVES */}
          {formation.objectives.length > 0 && <section className="mb-10">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Objectifs</h2>
            <div className="space-y-2">
              {formation.objectives.map((obj, i) => (
                <div key={i} className="bg-green-50 p-3 rounded-lg">
                  ✓ {obj}
                </div>
              ))}
            </div>
          </section>}

          {/* PROGRAM */}
          <section className="mb-10">
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Programme</h2>
            <div className="space-y-3">
              {formation.modules.map((module, i) => (
                <ProgramItem
                  key={i}
                  module={module}
                  defaultOpen={i === 0}
                />
              ))}
            </div>
          </section>

          {/* TRAINER */}
          {formation.trainer && (
            <section className="mb-10">
              <h2 className="text-2xl font-bold mb-4 text-gray-900">Formateur</h2>
              <div className="flex gap-4 items-start">
                {formation.trainer.avatarUrl && (
                  <img src={formation.trainer.avatarUrl} alt="" className="w-16 h-16 rounded-full object-cover flex-shrink-0" />
                )}
                <div>
                  <p className="font-bold">{formation.trainer.name}</p>
                  {formation.trainer.role && <p className="text-gray-600">{formation.trainer.role}</p>}
                  {formation.trainer.bio && <p className="text-gray-600 text-sm mt-2 whitespace-pre-line">{formation.trainer.bio}</p>}
                </div>
              </div>
            </section>
          )}

          {/* TESTIMONIALS */}
          {formation.testimonials.length > 0 && <section>
            <h2 className="text-2xl font-bold mb-4 text-gray-900">Témoignages</h2>
            <div className="space-y-4">
              {formation.testimonials.map((t, i) => (
                <div key={i} className="border p-4 rounded-xl">
                  <p className="font-bold">{t.name}</p>
                  <Stars count={t.stars} />
                  <p className="text-gray-600 italic">{t.text}</p>
                </div>
              ))}
            </div>
          </section>}
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:w-80 xl:w-96 flex-shrink-0">
          <div className="sticky top-24 space-y-4">

            {/* PRICE CARD */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
              <p className={`text-3xl font-bold text-center mb-1 ${
                formation.free
                  ? "text-green-500"
                  : "text-blue-600"
              }`}>
                {priceLabel(formation)}
              </p>

              <p className="text-center text-xs text-gray-500 mb-5">
                Accès complet à la formation
              </p>

              {/* <div className="space-y-2 mb-5">
                {formation.advantages.map((adv, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-green-500 text-sm">✓</span>
                    <span className="text-sm text-gray-700">{adv}</span>
                  </div>
                ))}
              </div> */}

              <FormationAccessButton formation={formation} />

              <p className="text-center text-xs text-gray-400 mt-3">
                {formation.lessonsCount} leçon{formation.lessonsCount > 1 ? "s" : ""}
                {formation.duration ? ` · ${formation.duration}` : ""}
                {formation.level ? ` · ${formation.level}` : ""}
              </p>
            </div>

            {/* INFO CARD */}
            {/* <div className="bg-white border border-gray-200 rounded-2xl p-6">
              <p className="font-bold text-gray-900 mb-4">
                Informations pratiques
              </p>

              <div className="space-y-3">
                {[
                  ["Durée", formation.duration],
                  ["Effort estimé", formation.effortPerWeek],
                  ["Langue", formation.language],
                  ["Niveau", formation.level],
                  ["Certificat", formation.certified],
                  ["Prérequis", formation.prerequisites],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex justify-between text-sm border-b border-gray-50 pb-2"
                  >
                    <span className="text-gray-500">{label}</span>
                    <span className="font-medium text-gray-800">
                      {value}
                    </span>
                  </div>
                ))}
              </div>
            </div> */}

          </div>
        </div>

      </div>
    </div>
  );
}