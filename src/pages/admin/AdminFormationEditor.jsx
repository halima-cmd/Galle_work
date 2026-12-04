import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import LoadState from '../../components/apprenant/LoadState'
import { createFormation, getAdminFormation, getTeachers, updateFormation } from '../../api/admin'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { videoEmbed } from '../../utils/video'

// Identifiant local (clé React) des modules, leçons, objectifs et témoignages en cours d'édition.
let seq = 0
const key = () => `k${++seq}`

const emptyLesson = () => ({ _key: key(), _open: true, code: null, title: '', type: 'TEXTE', duration: '', content: '', videoUrl: '' })
const emptyModule = () => ({ _key: key(), code: null, title: '', duration: '', lessons: [emptyLesson()] })

const EMPTY = {
  type: 'METIER', title: '', category: 'Sport', level: 'Débutant', price: '0', duration: '', imageUrl: '', description: '',
  objectives: [], trainerName: '', trainerRole: '', trainerBio: '', trainerAvatarUrl: '', testimonials: [],
  modules: [], teacherIds: [], published: false,
}

/** Données de l'API -> état de l'éditeur (chaînes pour les champs, clés locales). */
const toForm = f => ({
  ...EMPTY,
  ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v ?? ''])),
  price: String(f.price ?? 0),
  objectives: (f.objectives || []).map(text => ({ _key: key(), text })),
  testimonials: (f.testimonials || []).map(t => ({ _key: key(), ...t })),
  teacherIds: (f.teachers || []).map(t => t.id),
  modules: (f.modules || []).map(m => ({
    _key: key(), code: m.code || null, title: m.title || '', duration: m.duration || '',
    lessons: m.lessons.map(l => ({ _key: key(), _open: false, ...l, duration: l.duration || '', content: l.content || '', videoUrl: l.videoUrl || '' })),
  })),
})

/** État de l'éditeur -> requête (sans les clés locales). */
const toRequest = f => ({
  type: f.type, title: f.title, category: f.category, level: f.level,
  price: f.price === '' ? 0 : Number(f.price), duration: f.duration, imageUrl: f.imageUrl, description: f.description,
  objectives: f.objectives.map(o => o.text).filter(t => t.trim()),
  trainerName: f.trainerName, trainerRole: f.trainerRole, trainerBio: f.trainerBio, trainerAvatarUrl: f.trainerAvatarUrl,
  testimonials: f.testimonials.map(({ name, stars, text }) => ({ name, stars: Number(stars), text })),
  teacherIds: f.teacherIds,
  modules: f.modules.map(m => ({
    code: m.code, title: m.title, duration: m.duration,
    lessons: m.lessons.map(({ code, title, type, duration, content, videoUrl }) =>
      ({ code, title, type, duration, content, videoUrl: type === 'VIDEO' ? videoUrl : '' })),
  })),
  published: f.published,
})

/** "modules[0].lessons[2].title" -> "Module 1 › Leçon 3" */
const describePath = path => {
  const parts = []
  const m = path.match(/modules\[(\d+)\]/)
  const l = path.match(/lessons\[(\d+)\]/)
  const o = path.match(/objectives\[(\d+)\]/)
  const t = path.match(/testimonials\[(\d+)\]/)
  if (m) parts.push(`Module ${Number(m[1]) + 1}`)
  if (l) parts.push(`Leçon ${Number(l[1]) + 1}`)
  if (o) parts.push(`Objectif ${Number(o[1]) + 1}`)
  if (t) parts.push(`Témoignage ${Number(t[1]) + 1}`)
  return parts.join(' › ')
}

const move = (list, i, delta) => {
  const j = i + delta
  if (j < 0 || j >= list.length) return list
  const copy = [...list]
  ;[copy[i], copy[j]] = [copy[j], copy[i]]
  return copy
}

const inputCls = 'w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 outline-none focus:border-blue-500'

export default function AdminFormationEditor() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState(isNew ? { ...EMPTY, modules: [emptyModule()] } : null)
  const [meta, setMeta] = useState(null) // { id, enrollments, published }
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [dirty, setDirty] = useState(false)
  const topRef = useRef(null)
  const [teachers, setTeachers] = useState(null) // comptes professeur disponibles
  useEffect(() => { getTeachers().then(setTeachers).catch(() => setTeachers([])) }, [])

  const load = () =>
    getAdminFormation(id)
      .then(f => {
        setForm(toForm(f))
        setMeta({ id: f.id, enrollments: f.enrollments, published: f.published })
        if (location.state?.notice) setNotice(location.state.notice)
      })
      .catch(err => setLoadError(getErrorMessage(err, 'Impossible de charger la formation.')))
  useEffect(() => { if (!isNew) load() }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Prévenir avant de quitter la page avec des modifications non enregistrées
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = e => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const update = patch => { setForm(f => ({ ...f, ...(typeof patch === 'function' ? patch(f) : patch) })); setDirty(true); setNotice('') }
  const set = field => e => update({ [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const updateModule = (mi, patch) => update(f => ({ modules: f.modules.map((m, i) => (i === mi ? { ...m, ...patch } : m)) }))
  const updateLesson = (mi, li, patch) => update(f => ({
    modules: f.modules.map((m, i) => (i !== mi ? m : { ...m, lessons: m.lessons.map((l, j) => (j === li ? { ...l, ...patch } : l)) })),
  }))

  /** Vérifications rapides avant envoi ; ouvre les leçons à compléter. Le back revalide tout. */
  const checkForm = () => {
    const problems = []
    if (!form.title.trim()) problems.push('Le titre de la formation est requis.')
    form.modules.forEach((m, mi) => {
      if (!m.title.trim()) problems.push(`Module ${mi + 1} : titre requis.`)
      m.lessons.forEach((l, li) => {
        if (!l.title.trim()) problems.push(`Module ${mi + 1} › Leçon ${li + 1} : titre requis.`)
        if (l.type === 'VIDEO' && !l.videoUrl.trim()) problems.push(`Module ${mi + 1} › Leçon ${li + 1} : lien vidéo requis.`)
      })
    })
    form.testimonials.forEach((t, i) => {
      if (!t.name.trim() || !t.text.trim()) problems.push(`Témoignage ${i + 1} : nom et texte requis.`)
    })
    if (problems.length) {
      setForm(f => ({
        ...f,
        modules: f.modules.map(m => ({
          ...m,
          lessons: m.lessons.map(l => (!l.title.trim() || (l.type === 'VIDEO' && !l.videoUrl.trim()) ? { ...l, _open: true } : l)),
        })),
      }))
    }
    return problems
  }

  const save = async e => {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    const problems = checkForm()
    if (problems.length) {
      setError('Complétez les champs suivants avant d\'enregistrer :')
      setFieldErrors(Object.fromEntries(problems.map((p, i) => [`local${i}`, p])))
      topRef.current?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    setSaving(true)
    try {
      const body = toRequest(form)
      const saved = isNew ? await createFormation(body) : await updateFormation(id, body)
      setDirty(false)
      if (isNew) {
        navigate(`/admin/formations/${saved.id}`, {
          replace: true,
          state: { notice: saved.published ? 'Formation créée et publiée.' : 'Formation créée (brouillon, non visible sur le site).' },
        })
        return
      }
      setForm(toForm(saved))
      setMeta({ id: saved.id, enrollments: saved.enrollments, published: saved.published })
      setNotice(saved.published ? 'Modifications enregistrées et visibles sur le site.' : 'Modifications enregistrées (brouillon, non visible sur le site).')
    } catch (err) {
      setError(getErrorMessage(err, "L'enregistrement a échoué."))
      setFieldErrors(getFieldErrors(err))
    } finally {
      setSaving(false)
      topRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const title = isNew ? 'Nouvelle formation' : form?.title || 'Modifier la formation'

  if (!form) {
    return (
      <AdminLayout title="Modifier la formation">
        <LoadState loading={!loadError} error={loadError} onRetry={() => { setLoadError(''); load() }} />
      </AdminLayout>
    )
  }

  const lessonsCount = form.modules.reduce((a, m) => a + m.lessons.length, 0)
  const fieldErrorList = Object.entries(fieldErrors)

  return (
    <AdminLayout title={title} subtitle={isNew ? 'Créez une formation, ses modules et ses leçons' : `Formation n° ${meta?.id}`}>
      <div ref={topRef} className="scroll-mt-24" />
      <Link to="/admin/formations" className="text-sm text-blue-600 hover:underline">← Toutes les formations</Link>

      {notice && <p role="status" className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-3 rounded-xl">{notice}</p>}
      {error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
          <p className="font-semibold">{error}</p>
          {fieldErrorList.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {fieldErrorList.map(([path, msg]) => (
                <li key={path}>{describePath(path) ? `${describePath(path)} : ` : ''}{msg}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {!isNew && meta?.enrollments > 0 && (
        <p className="bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3 rounded-xl">
          {meta.enrollments} apprenant{meta.enrollments > 1 ? 's suivent' : ' suit'} cette formation. Leur progression est conservée
          quand vous modifiez ou réordonnez les leçons ; une leçon supprimée ne compte simplement plus.
        </p>
      )}

      <form onSubmit={save} noValidate className="space-y-6 pb-24">
        {/* ── Informations générales ── */}
        <Section title="Informations générales">
          <Field label="Titre *">
            <input value={form.title} onChange={set('title')} maxLength={200} required className={inputCls} placeholder="Ex. Manager Sportif Professionnel" />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Rubrique">
              <select value={form.type} onChange={set('type')} className={inputCls}>
                <option value="METIER">Apprendre un métier</option>
                <option value="DECOUVERTE">Découvrir un sujet</option>
              </select>
            </Field>
            <Field label="Catégorie">
              <input value={form.category} onChange={set('category')} maxLength={50} list="gw-categories" className={inputCls} />
              <datalist id="gw-categories"><option value="Sport" /><option value="eSport" /></datalist>
            </Field>
            <Field label="Niveau">
              <input value={form.level} onChange={set('level')} maxLength={50} list="gw-levels" className={inputCls} />
              <datalist id="gw-levels"><option value="Débutant" /><option value="Intermédiaire" /><option value="Avancé" /></datalist>
            </Field>
            <Field label="Durée affichée">
              <input value={form.duration} onChange={set('duration')} maxLength={50} className={inputCls} placeholder="Ex. 8 semaines" />
            </Field>
            <Field label="Prix (XOF)" hint="0 = formation gratuite. Les apprenants paient ce montant hors plateforme.">
              <input type="number" min="0" step="500" value={form.price} onChange={set('price')} className={inputCls} />
            </Field>
            <Field label="Image (lien https)">
              <input type="url" value={form.imageUrl} onChange={set('imageUrl')} maxLength={1000} className={inputCls} placeholder="https://…" />
            </Field>
          </div>
          {form.imageUrl && /^https?:\/\//.test(form.imageUrl) && (
            <img src={form.imageUrl} alt="Aperçu" className="h-32 rounded-xl object-cover border border-gray-100" />
          )}
          <Field label="Description">
            <textarea value={form.description} onChange={set('description')} rows={4} maxLength={20000} className={inputCls} />
          </Field>
        </Section>

        {/* ── Objectifs ── */}
        <Section title="Objectifs" subtitle="Ce que l'apprenant saura faire à la fin">
          {form.objectives.map((o, i) => (
            <div key={o._key} className="flex gap-2">
              <input value={o.text} maxLength={500} className={inputCls} placeholder={`Objectif ${i + 1}`}
                onChange={e => update(f => ({ objectives: f.objectives.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) }))} />
              <IconButton label="Supprimer l'objectif" onClick={() => update(f => ({ objectives: f.objectives.filter((_, j) => j !== i) }))}>✕</IconButton>
            </div>
          ))}
          <AddButton onClick={() => update(f => ({ objectives: [...f.objectives, { _key: key(), text: '' }] }))}>Ajouter un objectif</AddButton>
        </Section>

        {/* ── Programme ── */}
        <Section title="Programme" subtitle={`${form.modules.length} module${form.modules.length > 1 ? 's' : ''} · ${lessonsCount} leçon${lessonsCount > 1 ? 's' : ''}`}>
          {form.modules.length === 0 && <p className="text-sm text-gray-500">Aucun module. Ajoutez-en un pour créer des leçons.</p>}
          {form.modules.map((m, mi) => (
            <div key={m._key} className="border border-gray-200 rounded-xl overflow-hidden" data-module={mi}>
              <div className="bg-gray-50 p-4 flex gap-2 items-start flex-wrap sm:flex-nowrap">
                <span className="text-xs font-bold uppercase text-gray-400 pt-2.5 w-20 flex-shrink-0">Module {mi + 1}</span>
                <input value={m.title} onChange={e => updateModule(mi, { title: e.target.value })} required maxLength={300}
                  placeholder="Titre du module" aria-label={`Titre du module ${mi + 1}`} className={`${inputCls} font-semibold`} />
                <input value={m.duration} onChange={e => updateModule(mi, { duration: e.target.value })} maxLength={50}
                  placeholder="Durée" aria-label={`Durée du module ${mi + 1}`} className={`${inputCls} sm:w-36`} />
                <div className="flex gap-1">
                  <IconButton label="Monter le module" disabled={mi === 0} onClick={() => update(f => ({ modules: move(f.modules, mi, -1) }))}>↑</IconButton>
                  <IconButton label="Descendre le module" disabled={mi === form.modules.length - 1} onClick={() => update(f => ({ modules: move(f.modules, mi, 1) }))}>↓</IconButton>
                  <IconButton label="Supprimer le module" danger onClick={() => update(f => ({ modules: f.modules.filter((_, i) => i !== mi) }))}>✕</IconButton>
                </div>
              </div>

              <div className="divide-y divide-gray-100">
                {m.lessons.map((l, li) => (
                  <LessonEditor key={l._key} lesson={l} index={li} count={m.lessons.length}
                    onChange={patch => updateLesson(mi, li, patch)}
                    onMove={delta => updateModule(mi, { lessons: move(m.lessons, li, delta) })}
                    onRemove={() => updateModule(mi, { lessons: m.lessons.filter((_, j) => j !== li) })} />
                ))}
              </div>
              <div className="p-3 bg-white border-t border-gray-100">
                <AddButton onClick={() => updateModule(mi, { lessons: [...m.lessons, emptyLesson()] })}>Ajouter une leçon</AddButton>
              </div>
            </div>
          ))}
          <AddButton onClick={() => update(f => ({ modules: [...f.modules, emptyModule()] }))}>Ajouter un module</AddButton>
        </Section>

        {/* ── Professeurs (comptes) ── */}
        <Section title="Professeurs" subtitle="Ils animent les séances en visio de chaque étape et déposent les supports PDF">
          {teachers === null && <p className="text-sm text-gray-400">Chargement…</p>}
          {teachers?.length === 0 && (
            <p className="text-sm text-gray-500">
              Aucun compte professeur. Passez un compte en « Professeur » dans <Link to="/admin/utilisateurs" className="text-blue-600 hover:underline">Utilisateurs</Link>.
            </p>
          )}
          {teachers?.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-2">
              {teachers.map(t => (
                <label key={t.id} className="flex items-center gap-3 border border-gray-100 rounded-xl p-3 cursor-pointer hover:bg-gray-50">
                  <input type="checkbox" checked={form.teacherIds.includes(t.id)} className="w-4 h-4 accent-blue-600"
                    onChange={e => update(f => ({ teacherIds: e.target.checked ? [...f.teacherIds, t.id] : f.teacherIds.filter(x => x !== t.id) }))} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-gray-900 truncate">{t.nomComplet}</span>
                    <span className="block text-xs text-gray-500 truncate">{t.email}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </Section>

        {/* ── Formateur (affiché sur la fiche publique) ── */}
        <Section title="Formateur affiché sur la fiche" subtitle="Présentation publique (texte libre), indépendante des comptes professeur">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Nom"><input value={form.trainerName} onChange={set('trainerName')} maxLength={150} className={inputCls} /></Field>
            <Field label="Photo (lien https)"><input type="url" value={form.trainerAvatarUrl} onChange={set('trainerAvatarUrl')} maxLength={1000} className={inputCls} placeholder="https://…" /></Field>
          </div>
          <Field label="Rôle / expérience"><input value={form.trainerRole} onChange={set('trainerRole')} maxLength={500} className={inputCls} /></Field>
          <Field label="Biographie"><textarea value={form.trainerBio} onChange={set('trainerBio')} rows={3} maxLength={5000} className={inputCls} /></Field>
        </Section>

        {/* ── Témoignages ── */}
        <Section title="Témoignages">
          {form.testimonials.map((t, i) => {
            const setT = patch => update(f => ({ testimonials: f.testimonials.map((x, j) => (j === i ? { ...x, ...patch } : x)) }))
            return (
              <div key={t._key} className="border border-gray-100 rounded-xl p-4 space-y-2">
                <div className="flex gap-2">
                  <input value={t.name} onChange={e => setT({ name: e.target.value })} required maxLength={150} placeholder="Nom" aria-label={`Nom, témoignage ${i + 1}`} className={inputCls} />
                  <select value={t.stars} onChange={e => setT({ stars: Number(e.target.value) })} aria-label={`Note, témoignage ${i + 1}`} className={`${inputCls} w-28`}>
                    {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
                  </select>
                  <IconButton label="Supprimer le témoignage" danger onClick={() => update(f => ({ testimonials: f.testimonials.filter((_, j) => j !== i) }))}>✕</IconButton>
                </div>
                <textarea value={t.text} onChange={e => setT({ text: e.target.value })} required rows={2} maxLength={2000} placeholder="Témoignage" aria-label={`Texte, témoignage ${i + 1}`} className={inputCls} />
              </div>
            )
          })}
          <AddButton onClick={() => update(f => ({ testimonials: [...f.testimonials, { _key: key(), name: '', stars: 5, text: '' }] }))}>Ajouter un témoignage</AddButton>
        </Section>

        {/* ── Barre d'enregistrement ── */}
        <div className="fixed bottom-0 right-0 left-0 lg:left-64 z-20 bg-white border-t border-gray-200 px-6 py-3 flex items-center gap-4 flex-wrap">
          <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
            <input type="checkbox" checked={form.published} onChange={set('published')} className="w-4 h-4 accent-blue-600" />
            Publiée <span className="text-gray-400 hidden sm:inline">(visible dans le catalogue)</span>
          </label>
          {dirty && <span className="text-xs text-amber-600">Modifications non enregistrées</span>}
          <div className="ml-auto flex gap-2">
            <Link to="/admin/formations" className="px-4 py-2.5 text-sm text-gray-600 hover:underline">Annuler</Link>
            <button type="submit" disabled={saving}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl disabled:opacity-60">
              {saving ? 'Enregistrement…' : isNew ? 'Créer la formation' : 'Enregistrer'}
            </button>
          </div>
        </div>
      </form>
    </AdminLayout>
  )
}

function LessonEditor({ lesson: l, index, count, onChange, onMove, onRemove }) {
  const embed = l.type === 'VIDEO' && l.videoUrl ? videoEmbed(l.videoUrl) : null

  return (
    <div className="p-4" data-lesson={index}>
      <div className="flex items-center gap-2">
        <span className="w-7 h-7 rounded-full bg-gray-100 text-gray-500 text-xs font-semibold flex items-center justify-center flex-shrink-0">{index + 1}</span>
        <button type="button" onClick={() => onChange({ _open: !l._open })} className="flex-1 min-w-0 text-left">
          <span className={`block text-sm truncate ${l.title ? 'text-gray-900 font-medium' : 'text-gray-400 italic'}`}>{l.title || 'Leçon sans titre'}</span>
          {!l._open && (
            <span className="block text-xs text-gray-400 truncate">
              {l.type === 'VIDEO' ? 'Vidéo' : 'Texte'}{l.duration ? ` · ${l.duration}` : ''}
              {l.type === 'TEXTE' && !l.content ? ' · pas encore de contenu' : ''}
            </span>
          )}
        </button>
        <IconButton label={l._open ? 'Replier la leçon' : 'Modifier la leçon'} onClick={() => onChange({ _open: !l._open })}>{l._open ? '▴' : '✎'}</IconButton>
        <IconButton label="Monter la leçon" disabled={index === 0} onClick={() => onMove(-1)}>↑</IconButton>
        <IconButton label="Descendre la leçon" disabled={index === count - 1} onClick={() => onMove(1)}>↓</IconButton>
        <IconButton label="Supprimer la leçon" danger onClick={onRemove}>✕</IconButton>
      </div>

      <div className={l._open ? 'mt-3 space-y-3 pl-9' : 'hidden'}>
        <div className="grid sm:grid-cols-[1fr_9rem_8rem] gap-2">
          <input value={l.title} onChange={e => onChange({ title: e.target.value })} required maxLength={300} placeholder="Titre de la leçon"
            aria-label={`Titre de la leçon ${index + 1}`} className={inputCls} />
          <select value={l.type} onChange={e => onChange({ type: e.target.value })} aria-label={`Type de la leçon ${index + 1}`} className={inputCls}>
            <option value="TEXTE">Texte</option>
            <option value="VIDEO">Vidéo</option>
          </select>
          <input value={l.duration} onChange={e => onChange({ duration: e.target.value })} maxLength={50} placeholder="Durée"
            aria-label={`Durée de la leçon ${index + 1}`} className={inputCls} />
        </div>
        {l.type === 'VIDEO' && (
          <div>
            <input type="url" value={l.videoUrl} onChange={e => onChange({ videoUrl: e.target.value })} required maxLength={1000}
              placeholder="Lien YouTube, Vimeo ou fichier .mp4 (https://…)" aria-label={`Lien vidéo de la leçon ${index + 1}`} className={inputCls} />
            {l.videoUrl && (
              <p className={`text-xs mt-1 ${embed ? 'text-gray-500' : 'text-red-600'}`}>
                {!embed ? 'Lien invalide.' : embed.kind === 'iframe' ? '✓ La vidéo sera affichée dans la leçon.'
                  : embed.kind === 'file' ? '✓ Fichier vidéo lu directement dans la leçon.'
                  : 'Ce lien sera proposé en bouton « Regarder la vidéo » (lecteur intégré : YouTube, Vimeo ou .mp4).'}
              </p>
            )}
          </div>
        )}
        <textarea value={l.content} onChange={e => onChange({ content: e.target.value })} rows={l.type === 'VIDEO' ? 3 : 8} maxLength={100000}
          placeholder={l.type === 'VIDEO' ? 'Texte affiché sous la vidéo (facultatif)' : 'Contenu de la leçon. Les retours à la ligne sont conservés.'}
          aria-label={`Contenu de la leçon ${index + 1}`} className={inputCls} />
      </div>
    </div>
  )
}

function Section({ title, subtitle, children }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
      <div>
        <h2 className="font-bold text-gray-900">{title}</h2>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-400 mt-1">{hint}</span>}
    </label>
  )
}

function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className={`w-8 h-8 flex-shrink-0 rounded-lg border border-gray-200 bg-white text-sm disabled:opacity-30 ${danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-600 hover:bg-gray-50'}`}>
      {children}
    </button>
  )
}

function AddButton({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} className="text-sm text-blue-600 font-semibold hover:underline">+ {children}</button>
  )
}
