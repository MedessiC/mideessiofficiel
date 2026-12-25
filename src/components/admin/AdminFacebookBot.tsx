import { useEffect, useState } from 'react';
import {
  MessageSquare,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import { supabase, supabaseConfig } from '../../lib/supabase';

interface BotSettings {
  id: string;
  enabled: boolean;
  public_reply_enabled: boolean;
  private_reply_enabled: boolean;
  page_id: string;
  page_name: string;
  custom_instructions: string;
  updated_at: string;
}

interface CommentReplyRow {
  comment_id: string;
  post_id: string | null;
  author_name: string | null;
  comment_text: string;
  post_caption: string | null;
  classification: string;
  status: string;
  reason: string | null;
  public_reply_text: string | null;
  private_reply_text: string | null;
  private_reply_sent: boolean;
  error_message: string | null;
  created_at: string;
}

interface Readiness {
  has_page_token: boolean;
  has_gemini_key: boolean;
  has_app_secret: boolean;
  webhook_url: string;
}

async function callFbBotAdmin(payload: Record<string, unknown>) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Session administrateur expirée.');

  const res = await fetch(`${supabaseConfig.url}/functions/v1/facebook-comments-bot`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erreur serveur Facebook IA');
  return data;
}

export default function AdminFacebookBot() {
  const [settings, setSettings] = useState<BotSettings | null>(null);
  const [replies, setReplies] = useState<CommentReplyRow[]>([]);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [stats, setStats] = useState({ total: 0, replied: 0, needs_review: 0, private_sent: 0 });
  const [customNotes, setCustomNotes] = useState('');
  const [filter, setFilter] = useState<'all' | 'needs_review' | 'replied'>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});

  const loadState = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await callFbBotAdmin({ action: 'admin_get_state' });
      setSettings(data.settings as BotSettings);
      setCustomNotes((data.settings?.custom_instructions as string) ?? '');
      setReplies((data.replies ?? []) as CommentReplyRow[]);
      setReadiness(data.readiness as Readiness);
      if (data.stats) setStats(data.stats);
    } catch (err: any) {
      setError(err?.message || 'Impossible de charger le module Facebook IA.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const updateToggle = async (patch: Partial<BotSettings>) => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const data = await callFbBotAdmin({ action: 'admin_update_settings', ...patch });
      setSettings(data.settings as BotSettings);
      setNotice('Paramètres enregistrés.');
    } catch (err: any) {
      setError(err?.message || 'Échec de mise à jour.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncRecent = async () => {
    setSyncing(true);
    setError('');
    setNotice('');
    try {
      const data = await callFbBotAdmin({ action: 'admin_sync_recent', dry_run: false });
      const count = Array.isArray(data.processed) ? data.processed.length : 0;
      setNotice(`Scan terminé sur ${data.scanned_posts ?? 0} publications (${count} commentaire(s) traité(s)).`);
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Scan impossible.');
    } finally {
      setSyncing(false);
    }
  };

  const handleManualReply = async (row: CommentReplyRow, sendPrivate: boolean) => {
    const text = (draftReplies[row.comment_id] ?? row.public_reply_text ?? '').trim();
    if (text.length < 2) {
      setError('Saisissez votre réponse avant de publier.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await callFbBotAdmin({
        action: 'admin_manual_reply',
        comment_id: row.comment_id,
        reply_text: text,
        send_private: sendPrivate,
      });
      setNotice('Réponse publiée sur Facebook.');
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Impossible de publier la réponse.');
    } finally {
      setSaving(false);
    }
  };

  const handleIgnore = async (commentId: string) => {
    setSaving(true);
    setError('');
    try {
      await callFbBotAdmin({ action: 'admin_ignore_comment', comment_id: commentId });
      await loadState();
    } catch (err: any) {
      setError(err?.message || 'Action impossible.');
    } finally {
      setSaving(false);
    }
  };

  const copyWebhook = () => {
    if (!readiness?.webhook_url) return;
    navigator.clipboard.writeText(readiness.webhook_url);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  const filteredReplies = replies.filter((r) => {
    if (filter === 'needs_review') return r.status === 'needs_review' || r.status === 'error';
    if (filter === 'replied') return r.status === 'replied' || r.status === 'manual_replied';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
            <Sparkles className="w-4 h-4" />
            Automatisation Commentaires Facebook (Page &amp; Pubs)
          </div>
          <h2 className="text-lg font-black text-white mt-1">
            Réponses IA Mideessi + Messages privés Messenger
          </h2>
        </div>
        <div className="flex flex-nowrap items-center gap-2">
          <button
            type="button"
            disabled={syncing || loading}
            onClick={handleSyncRecent}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl bg-[var(--brand-gold)] text-[var(--brand-midnight)] text-xs font-black whitespace-nowrap hover:opacity-90 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
            <span className="sm:hidden">{syncing ? 'Scan…' : 'Scanner'}</span>
            <span className="hidden sm:inline">{syncing ? 'Scan en cours…' : 'Scanner les commentaires récents'}</span>
          </button>
          <button
            type="button"
            onClick={loadState}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl p-3.5 bg-red-500/15 border border-red-500/30 text-xs text-red-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl p-3.5 bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Statistiques rapides */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="text-gray-400">Commentaires suivis</div>
          <div className="text-2xl font-black text-white mt-1">{stats.total}</div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="text-gray-400">Répondus</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">{stats.replied}</div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="text-gray-400">À valider manuellement</div>
          <div className="text-2xl font-black text-amber-300 mt-1">{stats.needs_review}</div>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <div className="text-gray-400">DM privés envoyés</div>
          <div className="text-2xl font-black text-blue-300 mt-1">{stats.private_sent}</div>
        </div>
      </div>

      {/* Contrôles ON/OFF & Connexion Meta */}
      {settings && readiness && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="text-sm font-bold text-white">Pilotage en direct</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { key: 'enabled' as const, label: 'Bot Facebook IA', val: settings.enabled },
                { key: 'public_reply_enabled' as const, label: 'Réponses publiques', val: settings.public_reply_enabled },
                { key: 'private_reply_enabled' as const, label: 'DM privés auto', val: settings.private_reply_enabled },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  disabled={saving}
                  onClick={() => updateToggle({ [t.key]: !t.val })}
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    t.val
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-white'
                      : 'bg-black/30 border-white/10 text-gray-400'
                  }`}
                >
                  <div className="font-bold">{t.label}</div>
                  <div className="mt-1 text-[11px]">{t.val ? 'ACTIVÉ (ON)' : 'EN PAUSE (OFF)'}</div>
                </button>
              ))}
            </div>

            <div className="space-y-2 pt-2">
              <label className="block font-semibold text-gray-300">
                Consignes temporaires ajoutées à l’IA (optionnel — ex. promo, horaire, annonce)
              </label>
              <textarea
                rows={3}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Ex. Insister sur le lien https://mideessi.com/acces/contrat pour le paiement comptant ou échelonné."
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white placeholder-gray-500 outline-none focus:border-white/40 resize-none"
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => updateToggle({ custom_instructions: customNotes })}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold"
              >
                Enregistrer les consignes
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-white">État de la connexion Meta</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Page Facebook</span>
                <span className="font-mono text-white">{settings.page_name} ({settings.page_id})</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Jeton Page Meta</span>
                <span className={readiness.has_page_token ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {readiness.has_page_token ? 'Connecté' : 'À configurer'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Moteur IA Gemini</span>
                <span className={readiness.has_gemini_key ? 'text-emerald-400 font-bold' : 'text-red-300 font-bold'}>
                  {readiness.has_gemini_key ? 'Actif' : 'Manquant'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Signature Webhook Meta</span>
                <span className={readiness.has_app_secret ? 'text-emerald-400 font-bold' : 'text-amber-300 font-bold'}>
                  {readiness.has_app_secret ? 'Vérifiée' : 'Non vérifiée'}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-1.5">
              <div className="text-gray-400">URL Webhook (champ Meta `feed`)</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-2.5 py-2 rounded-lg bg-black/40 border border-white/10 text-[11px] text-gray-200 truncate">
                  {readiness.webhook_url}
                </code>
                <button
                  type="button"
                  onClick={copyWebhook}
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/15 text-white"
                  title="Copier l'URL Webhook"
                >
                  {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Journal des commentaires */}
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-blue-300" />
            Journal des commentaires Facebook
          </h3>
          <div className="flex gap-1.5 text-xs">
            {[
              { id: 'all' as const, label: `Tous (${replies.length})` },
              { id: 'needs_review' as const, label: `À valider (${stats.needs_review})` },
              { id: 'replied' as const, label: `Répondus (${stats.replied})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold ${
                  filter === tab.id ? 'bg-white text-[#09090B]' : 'bg-white/8 text-gray-300 hover:bg-white/15'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-8 text-center text-xs text-gray-400">Chargement…</div>
        ) : filteredReplies.length === 0 ? (
          <div className="py-10 text-center text-xs text-gray-400">
            Aucun commentaire dans cette vue pour le moment. Cliquez sur « Scanner les commentaires récents » ou attendez le prochain commentaire sur votre Page/pub.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReplies.map((row) => (
              <div key={row.comment_id} className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-white">
                    {row.author_name || 'Utilisateur Facebook'}{' '}
                    <span className="font-normal text-gray-400">
                      · {new Date(row.created_at).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-white/10 text-gray-200 uppercase text-[10px] font-bold">
                      {row.classification}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        row.status === 'replied' || row.status === 'manual_replied'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : row.status === 'needs_review'
                          ? 'bg-amber-500/20 text-amber-200'
                          : row.status === 'error'
                          ? 'bg-red-500/20 text-red-200'
                          : 'bg-white/10 text-gray-400'
                      }`}
                    >
                      {row.status}
                    </span>
                  </div>
                </div>

                <p className="text-gray-100 leading-relaxed bg-white/5 rounded-lg p-3">
                  « {row.comment_text} »
                </p>

                {row.public_reply_text && (row.status === 'replied' || row.status === 'manual_replied') && (
                  <div className="pl-3 border-l-2 border-emerald-400 text-gray-300 space-y-1">
                    <div className="text-[11px] font-bold text-emerald-300">
                      Réponse Mideessi {row.private_reply_sent ? '· + DM privé envoyé' : ''}
                    </div>
                    <p>{row.public_reply_text}</p>
                  </div>
                )}

                {row.error_message && (
                  <div className="text-red-300 text-[11px]">Erreur : {row.error_message}</div>
                )}

                {(row.status === 'needs_review' || row.status === 'error') && (
                  <div className="space-y-2 pt-1">
                    {row.reason && <div className="text-amber-200/90 text-[11px]">{row.reason}</div>}
                    <textarea
                      rows={2}
                      value={draftReplies[row.comment_id] ?? row.public_reply_text ?? ''}
                      onChange={(e) =>
                        setDraftReplies((prev) => ({ ...prev, [row.comment_id]: e.target.value }))
                      }
                      placeholder="Rédigez ou ajustez votre réponse publique Mideessi…"
                      className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-white outline-none focus:border-white/40 resize-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleManualReply(row, true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 font-bold"
                      >
                        <Send className="w-3 h-3" />
                        Publier + DM privé
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleManualReply(row, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold"
                      >
                        Publier uniquement
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleIgnore(row.comment_id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400"
                      >
                        <XCircle className="w-3 h-3" />
                        Ignorer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
