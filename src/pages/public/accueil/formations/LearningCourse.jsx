import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { completeLesson, startFormation } from "../../../../api/enrollments";
import { getFormationContent } from "../../../../api/formations";
import { getErrorMessage } from "../../../../api/client";
import { videoEmbed } from "../../../../utils/video";
import { sessionStatus } from "../../../../utils/classroom";
import { useNow } from "../../../../hooks/useNow";
import { formatDateTime, formatShortDateTime } from "../../../../utils/format";
import JoinSessionButton from "../../../../components/classroom/JoinSessionButton";
import DocumentList from "../../../../components/classroom/DocumentList";

/** Leçons à plat, dans l'ordre du programme. */
const flatten = formation => (formation?.modules || []).flatMap((m, mi) =>
  m.lessons.map(l => ({ ...l, moduleIndex: mi, moduleTitle: m.title })));

/** Première leçon non terminée (ou la première si tout est terminé). */
const nextLessonOf = (lessons, completedLessons = []) => {
  const done = new Set(completedLessons);
  return lessons.find(l => !done.has(l.id)) || lessons[0] || null;
};

export default function LearningCourse() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [formation, setFormation] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const lessons = useMemo(() => flatten(formation), [formation]);

  const [enrollment, setEnrollment] = useState(null);
  const [currentLessonId, setCurrentLessonId] = useState(null);
  const [error, setError] = useState("");
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [saving, setSaving] = useState(false);
  // Horloge (30 s) : le bouton « Rejoindre » s'active à l'heure sans recharger la page
  const now = useNow();

  // Commence (ou reprend) la formation côté serveur, charge le contenu des leçons,
  // puis se place sur la première leçon non terminée.
  useEffect(() => {
    let cancelled = false;
    startFormation(Number(id))
      .then(e => getFormationContent(id).then(content => [e, content]))
      .then(([e, content]) => {
        if (cancelled) return;
        setFormation(content);
        setEnrollment(e);
        setCurrentLessonId(nextLessonOf(flatten(content), e.completedLessons)?.id);
      })
      .catch(err => {
        if (cancelled) return;
        const status = err.response?.status;
        if (status === 402) setPaymentRequired(true); // formation payante non réglée
        else if (status === 404 || status === 400) setNotFound(true);
        else setError(getErrorMessage(err, "Impossible de charger votre progression."));
      });
    return () => { cancelled = true; };
  }, [id]);

  if (notFound) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-2xl font-bold text-gray-700">Formation introuvable</p>
        <Link to="/formations" className="bg-blue-600 text-white px-6 py-2 rounded-full hover:bg-blue-700">
          Voir les formations
        </Link>
      </div>
    );
  }

  if (paymentRequired) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Formation payante</h1>
        <p className="text-gray-500 max-w-md">
          Cette formation est accessible une fois votre paiement validé par l'administrateur.
        </p>
        <Link to={`/formations/${id}`} className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl">
          Voir la formation
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-red-600">{error}</p>
        <button onClick={() => window.location.reload()} className="text-blue-600 hover:underline">Réessayer</button>
      </div>
    );
  }

  if (!enrollment || !formation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Séance d'un module avec son statut recalculé à chaque tic d'horloge
  const live = s => (s ? { ...s, status: sessionStatus(s.startsAt, s.durationMinutes, now) } : null);
  const liveModuleIndex = formation.modules.findIndex(m => live(m.session)?.status === "OPEN");
  const liveModule = formation.modules[liveModuleIndex];

  const completed = new Set(enrollment.completedLessons);
  const isFinished = enrollment.status === "TERMINEE";
  const currentIndex = lessons.findIndex(l => l.id === currentLessonId);
  const currentLesson = lessons[currentIndex];
  const isLast = currentIndex === lessons.length - 1;
  const remainingAfterCurrent = lessons.filter(l => l.id !== currentLessonId && !completed.has(l.id)).length;

  // Valide la leçon courante côté serveur puis passe à la suivante.
  const handleNext = async () => {
    if (!currentLesson) return;
    setSaving(true);
    try {
      const updated = completed.has(currentLesson.id)
        ? enrollment
        : await completeLesson(formation.id, currentLesson.id);
      setEnrollment(updated);
      if (!isLast) setCurrentLessonId(lessons[currentIndex + 1].id);
      else if (updated.status !== "TERMINEE") setCurrentLessonId(nextLessonOf(lessons, updated.completedLessons)?.id);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(getErrorMessage(err, "Impossible d'enregistrer votre progression."));
    } finally {
      setSaving(false);
    }
  };

  const previousLesson = () => {
    if (currentIndex > 0) setCurrentLessonId(lessons[currentIndex - 1].id);
  };

  // Libellé du bouton principal selon l'étape
  const nextLabel = isFinished
    ? (isLast ? null : "Leçon suivante →")
    : remainingAfterCurrent === 0 && !completed.has(currentLesson?.id)
      ? "Terminer la formation ✓"
      : "Leçon terminée, suivante →";

  return (
    <div className="h-screen flex bg-white overflow-hidden">

      {/* SIDEBAR */}
      <aside className="w-96 border-r border-gray-200 bg-white overflow-y-auto hidden lg:block">

        {/* HEADER */}
        <div className="sticky top-0 bg-white border-b z-10 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold text-xl text-gray-900">Table des matières</h2>
            <button onClick={() => navigate("/apprenant")} className="text-gray-400 hover:text-gray-700" aria-label="Fermer">
              ✕
            </button>
          </div>

          {/* PROGRESS */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Progression · {enrollment.completedCount}/{enrollment.totalLessons} leçons</span>
              <span>{enrollment.progress}%</span>
            </div>
            <div className="w-full bg-gray-100 h-2 rounded-full">
              <div className="bg-green-500 h-2 rounded-full transition-all" style={{ width: `${enrollment.progress}%` }} />
            </div>
          </div>
        </div>

        {/* MODULES */}
        <div className="pb-10">
          {formation.modules.map((module, index) => (
            <div key={index}>
              <div className="bg-gray-100 px-6 py-5">
                <p className="text-xs uppercase text-gray-500 font-semibold">Étape {index + 1}</p>
                <h3 className="font-bold text-lg mt-1 text-gray-900">{module.title}</h3>
                {(module.session || module.documents.length > 0) && (
                  <p className="text-xs text-gray-500 mt-1 flex flex-wrap gap-x-3">
                    {module.session && (
                      <span className={live(module.session).status === "OPEN" ? "text-red-600 font-semibold" : ""}>
                        {live(module.session).status === "OPEN" ? "En direct" : live(module.session).status === "ENDED" ? "Séance passée" : formatShortDateTime(module.session.startsAt)}
                      </span>
                    )}
                    {module.documents.length > 0 && <span>{module.documents.length} PDF</span>}
                  </p>
                )}
              </div>

              {lessons.filter(l => l.moduleIndex === index).map(lesson => {
                const isActive = lesson.id === currentLessonId;
                const isDone = completed.has(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    onClick={() => setCurrentLessonId(lesson.id)}
                    className={`w-full flex items-center gap-4 px-6 py-4 text-left transition ${isActive ? "bg-blue-50" : "hover:bg-gray-50"}`}
                  >
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center text-sm font-semibold flex-shrink-0 ${
                        isDone
                          ? "bg-green-600 text-white border-green-600"
                          : isActive
                          ? "border-blue-600 text-blue-600"
                          : "border-gray-300 text-gray-500"
                      }`}
                    >
                      {isDone ? "✓" : lessons.indexOf(lesson) + 1}
                    </div>
                    <span className={`text-sm flex-1 ${isActive ? "font-semibold text-blue-600" : "text-gray-700"}`}>
                      {lesson.title}
                      {(lesson.type === "VIDEO" || lesson.duration) && (
                        <span className="block text-xs font-normal text-gray-400 mt-0.5">
                          {lesson.type === "VIDEO" ? "▶ Vidéo" : ""}{lesson.type === "VIDEO" && lesson.duration ? " · " : ""}{lesson.duration}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </aside>

      {/* CONTENT */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-6 md:px-10 py-10">

          <Link to={`/formations/${formation.id}`} className="inline-block mb-8 text-blue-600 hover:underline">
            ← Retour à la formation
          </Link>

          {/* Séance en visio en cours */}
          {liveModule && (
            <div className="mb-8 bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center gap-4 flex-wrap" role="status">
              <div className="flex-1 min-w-0">
                <p className="text-red-800 font-bold">Séance en direct : Étape {liveModuleIndex + 1} · {liveModule.title}</p>
                <p className="text-red-700 text-sm mt-0.5">
                  {formatDateTime(liveModule.session.startsAt)} · {liveModule.session.durationMinutes} min, avec votre professeur
                </p>
              </div>
              <JoinSessionButton formationId={formation.id} moduleCode={liveModule.code} session={live(liveModule.session)} />
            </div>
          )}

          {/* Formation terminée */}
          {isFinished && (
            <div className="mb-8 bg-green-50 border border-green-200 rounded-2xl p-6">
              <p className="text-green-800 font-bold text-lg">Félicitations, vous avez terminé cette formation !</p>
              <p className="text-green-700 text-sm mt-1">
                Certificat n° <span className="font-mono font-semibold">{enrollment.certificateCode}</span>
              </p>
              <Link to="/apprenant" className="inline-block mt-4 bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl">
                Voir mon tableau de bord
              </Link>
            </div>
          )}

          <p className="text-sm text-gray-500 mb-2">{formation.title} · {currentLesson?.moduleTitle}</p>
          <h1 className="text-4xl font-bold mb-8 text-gray-900">{currentLesson?.title}</h1>

          {lessons.length === 0 && (
            <p className="text-gray-500">Cette formation ne contient pas encore de leçon.</p>
          )}

          {currentLesson && <LessonBody lesson={currentLesson} imageUrl={formation.imageUrl} />}

          {/* Séance et supports de l'étape en cours */}
          {currentLesson && (() => {
            const m = formation.modules[currentLesson.moduleIndex];
            if (!m.session && m.documents.length === 0) return null;
            const s = live(m.session);
            return (
              <section className="mt-12 border border-gray-200 rounded-2xl p-5 space-y-4" aria-label="Séance et supports de l'étape">
                <p className="text-xs uppercase text-gray-500 font-semibold">Étape {currentLesson.moduleIndex + 1} · {m.title}</p>
                {s && (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div>
                      <p className="font-semibold text-gray-900">Séance en visio avec votre professeur</p>
                      <p className="text-sm text-gray-500">{formatDateTime(s.startsAt)} · {s.durationMinutes} min</p>
                    </div>
                    <JoinSessionButton formationId={formation.id} moduleCode={m.code} session={s} size="sm" />
                  </div>
                )}
                <div>
                  <p className="font-semibold text-gray-900 mb-2">Supports du cours</p>
                  <DocumentList documents={m.documents}
                    empty={s && s.status !== "ENDED" ? "Le professeur déposera ses supports après la séance." : "Aucun document pour cette étape."} />
                </div>
              </section>
            );
          })()}

          {/* NAVIGATION */}
          <div className="mt-12 flex justify-between gap-3">
            <button
              onClick={previousLesson}
              disabled={currentIndex <= 0}
              className="px-6 py-3 border rounded-xl disabled:opacity-50"
            >
              ← Leçon précédente
            </button>

            {nextLabel && (
              <button
                onClick={handleNext}
                disabled={saving}
                className="px-6 py-3 bg-blue-600 text-white rounded-xl disabled:opacity-50"
              >
                {saving ? "Enregistrement…" : nextLabel}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/** Contenu d'une leçon : vidéo éventuelle, puis texte (brut, retours à la ligne conservés). */
function LessonBody({ lesson, imageUrl }) {
  const video = lesson.type === "VIDEO" && lesson.videoUrl ? videoEmbed(lesson.videoUrl) : null;

  return (
    <>
      {video?.kind === "iframe" && (
        <div className="aspect-video w-full mb-10 rounded-2xl overflow-hidden bg-black">
          <iframe
            key={video.src}
            src={video.src}
            title={lesson.title}
            className="w-full h-full"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      )}
      {video?.kind === "file" && (
        <video key={video.src} src={video.src} controls className="w-full mb-10 rounded-2xl bg-black" />
      )}
      {video?.kind === "link" && (
        <a href={video.src} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mb-10 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-3 rounded-xl">
          ▶ Regarder la vidéo
        </a>
      )}
      {lesson.type !== "VIDEO" && imageUrl && !lesson.content && (
        <img src={imageUrl} className="w-full max-h-96 object-cover rounded-2xl mb-10" alt="" />
      )}

      {lesson.content ? (
        <div className="text-gray-700 leading-relaxed whitespace-pre-line text-[17px]">{lesson.content}</div>
      ) : lesson.type !== "VIDEO" && (
        <p className="text-gray-500 italic">Le contenu de cette leçon sera bientôt disponible.</p>
      )}
    </>
  );
}
