import { useEffect, useState } from 'react';
import { BookOpen, Edit3, Eye, EyeOff, GraduationCap, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import CloudinaryUploader from './CloudinaryUploader';

type Formation = {
  id: string;
  title: string;
  description: string | null;
  level: string | null;
  duration: string | null;
  price: number | string | null;
  category: string | null;
  cover: string | null;
  is_published: boolean;
  created_at: string;
};

type FormationDraft = Omit<Formation, 'id' | 'created_at'>;

const EMPTY_FORMATION: FormationDraft = {
  title: '',
  description: '',
  level: 'Débutant',
  duration: '',
  price: 0,
  category: 'Numérique',
  cover: '',
  is_published: false,
};

const formatPrice = (price: Formation['price']) => {
  const amount = Number(price || 0);
  return amount === 0 ? 'Gratuit' : `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
};

export default function LearningManager() {
  const [formations, setFormations] = useState<Formation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Formation | null>(null);
  const [draft, setDraft] = useState<FormationDraft>(EMPTY_FORMATION);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadFormations = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('formations').select('*').order('created_at', { ascending: false });
    if (error) setNotice({ type: 'error', text: `Impossible de charger les formations : ${error.message}` });
    else setFormations((data as Formation[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    void loadFormations();
  }, []);

  const closeForm = () => {
    setFormOpen(false);
    setEditing(null);
    setDraft(EMPTY_FORMATION);
  };

  const openCreate = () => {
    setNotice(null);
    setEditing(null);
    setDraft(EMPTY_FORMATION);
    setFormOpen(true);
  };

  const openEdit = (formation: Formation) => {
    setNotice(null);
    setEditing(formation);
    setDraft({
      title: formation.title,
      description: formation.description || '',
      level: formation.level || 'Débutant',
      duration: formation.duration || '',
      price: formation.price ?? 0,
      category: formation.category || 'Numérique',
      cover: formation.cover || '',
      is_published: formation.is_published,
    });
    setFormOpen(true);
  };

  const saveFormation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.title.trim() || !draft.description?.trim()) {
      setNotice({ type: 'error', text: 'Le titre et la description sont obligatoires.' });
      return;
    }

    setSaving(true);
    setNotice(null);
    const payload = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      price: Number(draft.price || 0),
    };
    const { error } = editing
      ? await supabase.from('formations').update(payload).eq('id', editing.id)
      : await supabase.from('formations').insert(payload);

    setSaving(false);
    if (error) {
      setNotice({ type: 'error', text: `La formation n’a pas été enregistrée : ${error.message}` });
      return;
    }

    closeForm();
    setNotice({
      type: 'success',
      text: editing ? 'Formation mise à jour.' : 'Formation créée. Publiez-la quand elle est prête.',
    });
    await loadFormations();
  };

  const togglePublication = async (formation: Formation) => {
    const { error } = await supabase
      .from('formations')
      .update({ is_published: !formation.is_published })
      .eq('id', formation.id);
    if (error) {
      setNotice({ type: 'error', text: `La publication n’a pas été modifiée : ${error.message}` });
      return;
    }
    setNotice({
      type: 'success',
      text: formation.is_published ? 'Formation retirée du catalogue public.' : 'Formation publiée sur MIDEESSI Learn.',
    });
    await loadFormations();
  };

  const deleteFormation = async (formation: Formation) => {
    if (!window.confirm(`Supprimer définitivement « ${formation.title} » ?`)) return;
    const { error } = await supabase.from('formations').delete().eq('id', formation.id);
    if (error) {
      setNotice({ type: 'error', text: `La formation n’a pas été supprimée : ${error.message}` });
      return;
    }
    setNotice({ type: 'success', text: 'Formation supprimée.' });
    await loadFormations();
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111]">
            Formations et livres
          </h2>
          <p className="max-w-2xl text-sm text-[#4B5563]">
            Préparez vos formations en brouillon puis publiez-les dans le catalogue MIDEESSI Learn.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-full bg-[#191970] hover:bg-[#141560] px-4 py-2.5 text-xs sm:text-sm font-medium text-white transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Nouvelle formation</span>
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            notice.type === 'success'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
              : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
          }`}
        >
          {notice.text}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4 sm:px-6">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#111111]">
                <GraduationCap className="h-4 w-4 text-[#191970]" />
                <span>Formations</span>
              </h3>
              <p className="mt-0.5 text-xs text-[#6B7280]">
                {formations.length} formation{formations.length > 1 ? 's' : ''} enregistrée
                {formations.length > 1 ? 's' : ''}
              </p>
            </div>
            <Link to="/apprendre" target="_blank" className="text-xs font-medium text-[#191970] hover:underline">
              Voir le catalogue
            </Link>
          </div>

          {loading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="h-6 w-6 animate-spin text-[#191970]" />
            </div>
          ) : formations.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <GraduationCap className="mx-auto h-9 w-9 text-[#9CA3AF]" />
              <p className="text-sm font-medium text-[#111111]">Aucune formation pour le moment</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {formations.map((formation) => (
                <article
                  key={formation.id}
                  className="flex flex-col gap-4 px-5 py-4 sm:px-6 sm:flex-row sm:items-center sm:justify-between hover:bg-[#FAFAFA] transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-medium ${
                          formation.is_published ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {formation.is_published ? 'Publié' : 'Brouillon'}
                      </span>
                      <span className="text-[#D1D5DB]">/</span>
                      <span className="text-[#6B7280]">
                        {formation.category || 'Sans catégorie'} — {formation.level || 'Tous niveaux'}
                      </span>
                    </div>
                    <h4 className="truncate text-sm font-semibold text-[#111111]">{formation.title}</h4>
                    <p className="line-clamp-1 text-xs text-[#6B7280]">
                      {formation.duration || 'Durée à préciser'} — {formatPrice(formation.price)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void togglePublication(formation)}
                      title={formation.is_published ? 'Dépublier' : 'Publier'}
                      className="rounded-lg border border-[#E5E7EB] bg-white p-2 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111111] transition-colors"
                    >
                      {formation.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(formation)}
                      title="Modifier"
                      className="rounded-lg border border-[#E5E7EB] bg-white p-2 text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#191970] transition-colors"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteFormation(formation)}
                      title="Supprimer"
                      className="rounded-lg border border-[#E5E7EB] bg-white p-2 text-[#6B7280] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-[#E5E7EB] bg-white p-6 self-start">
          <BookOpen className="h-6 w-6 text-[#191970]" />
          <h3 className="mt-4 text-base font-semibold text-[#111111]">Livres PDF</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
            Gérez vos livres, couvertures, fichiers PDF et quiz dans l’éditeur de bibliothèque dédié.
          </p>
          <Link
            to="/admin/pdfs"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#191970] text-[#191970] hover:bg-[#F3F4F6] px-4 py-2.5 text-sm font-medium transition-colors"
          >
            <Edit3 className="h-4 w-4" />
            <span>Ouvrir l’éditeur PDF</span>
          </Link>
        </aside>
      </div>

      {formOpen && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black/40 p-4 backdrop-blur-sm">
          <div className="mx-auto my-8 max-w-2xl rounded-2xl border border-[#E5E7EB] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] p-6">
              <div>
                <h3 className="text-lg font-semibold text-[#111111]">
                  {editing ? 'Modifier la formation' : 'Nouvelle formation'}
                </h3>
                <p className="mt-0.5 text-xs text-[#6B7280]">
                  Ces informations s’affichent dans le catalogue MIDEESSI Learn.
                </p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-full p-2 text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111111]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={(event) => void saveFormation(event)} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="sm:col-span-2 text-xs font-medium text-[#111111]">
                  Titre *
                  <input
                    required
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  />
                </label>
                <label className="sm:col-span-2 text-xs font-medium text-[#111111]">
                  Description *
                  <textarea
                    required
                    rows={4}
                    value={draft.description || ''}
                    onChange={(event) => setDraft({ ...draft, description: event.target.value })}
                    className="mt-1.5 w-full resize-y rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  />
                </label>
                <label className="text-xs font-medium text-[#111111]">
                  Catégorie
                  <input
                    value={draft.category || ''}
                    onChange={(event) => setDraft({ ...draft, category: event.target.value })}
                    placeholder="Ex. Développement web"
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  />
                </label>
                <label className="text-xs font-medium text-[#111111]">
                  Niveau
                  <select
                    value={draft.level || 'Débutant'}
                    onChange={(event) => setDraft({ ...draft, level: event.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  >
                    <option>Débutant</option>
                    <option>Intermédiaire</option>
                    <option>Avancé</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-[#111111]">
                  Durée
                  <input
                    value={draft.duration || ''}
                    onChange={(event) => setDraft({ ...draft, duration: event.target.value })}
                    placeholder="Ex. 6 heures"
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  />
                </label>
                <label className="text-xs font-medium text-[#111111]">
                  Prix (FCFA)
                  <input
                    min="0"
                    type="number"
                    value={draft.price ?? 0}
                    onChange={(event) => setDraft({ ...draft, price: Number(event.target.value) })}
                    className="mt-1.5 w-full rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970]"
                  />
                </label>
              </div>

              <CloudinaryUploader
                label="Image de couverture"
                value={draft.cover || ''}
                onChange={(cover) => setDraft({ ...draft, cover })}
                folder="mideessi/formations"
                accept="image/*"
              />

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#FAFAFA] p-3.5 text-sm font-medium text-[#111111]">
                <input
                  type="checkbox"
                  checked={draft.is_published}
                  onChange={(event) => setDraft({ ...draft, is_published: event.target.checked })}
                  className="h-4 w-4 accent-[#191970]"
                />
                <span>Publier dès l’enregistrement</span>
              </label>

              <div className="flex justify-end gap-2.5 border-t border-[#E5E7EB] pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] px-4 py-2 text-xs sm:text-sm font-medium text-[#111111]"
                >
                  Annuler
                </button>
                <button
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-full bg-[#191970] hover:bg-[#141560] px-5 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editing ? 'Enregistrer' : 'Créer la formation'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
