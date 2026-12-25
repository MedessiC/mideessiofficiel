import { useEffect, useState } from 'react';
import {
  MessageSquare,
  RefreshCw,
  Send,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { supabase, supabaseConfig } from '../../lib/supabase';

interface BotSettings {
  id: string;
  enabled: boolean;
  instagram_enabled: boolean;
  public_reply_enabled: boolean;
  private_reply_enabled: boolean;
  page_id: string;
  page_name: string;
  ig_account_id: string;
  ig_username: string;
  custom_instructions: string;
  updated_at: string;
}

interface CommentReplyRow {
  platform?: 'facebook' | 'instagram';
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
  has_instagram_link?: boolean;
  ig_account_id?: string;
  ig_username?: string;
  webhook_url: string;
}

const CLASSIFICATION_LABELS: Record<string, string> = {
  prospect: 'Prospect',
  question: 'Question',
  praise: 'Compliment',
  negative: 'Sensible',
  spam: 'Spam',
  self: 'Mideessi',
  ignored: 'Ignoré',
};

const STATUS_META: Record<string, { label: string; badgeClass: string }> = {
  replied: {
    label: 'Répondu par l’IA',
    badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  },
  manual_replied: {
    label: 'Répondu manuellement',
    badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
  },
  needs_review: {
    label: 'À valider',
    badgeClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  error: {
    label: 'Erreur d’envoi',
    badgeClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  },
  ignored: {
    label: 'Ignoré',
    badgeClass: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
  },
};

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
  if (!res.ok) throw new Error(data.error || 'Erreur serveur Meta IA');
  return data;
}

export default function AdminFacebookBot() {
  const [settings, setSettings] = useState<BotSettings | null>(null);
  const [replies, setReplies] = useState<CommentReplyRow[]>([]);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [stats, setStats] = useState({
    total: 0,
    replied: 0,
    needs_review: 0,
    private_sent: 0,
    facebook_count: 0,
    instagram_count: 0,
  });
  const [customNotes, setCustomNotes] = useState('');
  const [filter, setFilter] = useState<'all' | 'needs_review' | 'replied'>('all');
  const [platformFilter, setPlatformFilter] = useState<'all' | 'facebook' | 'instagram'>('all');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de charger le module Meta IA.');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Échec de mise à jour.');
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
      const fbCount = typeof data.scanned_fb_posts === 'number' ? data.scanned_fb_posts : (data.scanned_posts ?? 0);
      const igCount = typeof data.scanned_ig_media === 'number' ? data.scanned_ig_media : 0;
      setNotice(
        `Scan terminé : ${fbCount} publication(s) Facebook et ${igCount} média(s) Instagram (${count} commentaire(s) traité(s)).`,
      );
      await loadState();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Scan impossible.');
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
      const label = row.platform === 'instagram' ? 'Instagram' : 'Facebook';
      setNotice(`Réponse publiée sur ${label}.`);
      await loadState();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible de publier la réponse.');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Action impossible.');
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
    const plat = r.platform === 'instagram' ? 'instagram' : 'facebook';
    if (platformFilter !== 'all' && plat !== platformFilter) return false;
    if (filter === 'needs_review') return r.status === 'needs_review' || r.status === 'error';
    if (filter === 'replied') return r.status === 'replied' || r.status === 'manual_replied';
    return true;
  });

  const igUsername = settings?.ig_username || readiness?.ig_username || 'mideessiofficiel_';
  const igAccountId = settings?.ig_account_id || readiness?.ig_account_id || '17841480214394399';

  return (
    <div className="space-y-8">
      {/* En-tête de section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111]">
            Réponses automatiques Facebook &amp; Instagram
          </h2>
          <p className="text-sm text-[#4B5563]">
            Réponses publiques IA et messages privés sur la Page Facebook Mideessi et le compte Instagram @{igUsername}.
          </p>
        </div>

        <div className="flex flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={syncing || loading}
            onClick={handleSyncRecent}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#191970] hover:bg-[#141560] text-white text-xs sm:text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
            <span className="sm:hidden">{syncing ? 'Scan…' : 'Scanner'}</span>
            <span className="hidden sm:inline">{syncing ? 'Scan en cours…' : 'Scanner FB & IG'}</span>
          </button>
          <button
            type="button"
            onClick={loadState}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] text-xs sm:text-sm font-medium whitespace-nowrap transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 shrink-0 text-[#4B5563] ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="rounded-xl p-4 bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#15803D] flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Bandeau chiffré unifié */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7EB]">
        {[
          { label: 'Commentaires suivis', value: stats.total, accent: 'text-[#111111]' },
          { label: 'Répondus', value: stats.replied, accent: 'text-[#15803D]' },
          { label: 'À valider manuellement', value: stats.needs_review, accent: 'text-[#B45309]' },
          { label: 'Messages privés envoyés', value: stats.private_sent, accent: 'text-[#191970]' },
        ].map((item) => (
          <div key={item.label} className="px-5 py-5 sm:px-6">
            <div className="text-xs font-medium text-[#6B7280]">{item.label}</div>
            <div className={`text-2xl sm:text-[28px] font-bold tracking-[-0.02em] mt-1.5 tabular-nums ${item.accent}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>

      {/* Contrôles ON/OFF & État Meta */}
      {settings && readiness && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
            <h3 className="text-base font-semibold text-[#111111]">Pilotage en direct</h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'enabled' as const, label: 'Bot Meta IA', val: settings.enabled },
                { key: 'instagram_enabled' as const, label: 'Instagram IA', val: settings.instagram_enabled ?? true },
                { key: 'public_reply_enabled' as const, label: 'Réponses pub.', val: settings.public_reply_enabled },
                { key: 'private_reply_enabled' as const, label: 'Messages privés', val: settings.private_reply_enabled },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  disabled={saving}
                  onClick={() => updateToggle({ [t.key]: !t.val })}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    t.val
                      ? 'bg-[#FAFAFA] border-[#191970] text-[#111111]'
                      : 'bg-white border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-semibold">{t.label}</span>
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        t.val ? 'bg-[#15803D]' : 'bg-[#D1D5DB]'
                      }`}
                    />
                  </div>
                  <div className={`mt-1.5 text-xs font-medium ${t.val ? 'text-[#15803D]' : 'text-[#6B7280]'}`}>
                    {t.val ? 'Activé' : 'En pause'}
                  </div>
                </button>
              ))}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
              <label htmlFor="fb-custom-notes" className="block text-sm font-medium text-[#111111]">
                Consignes complémentaires pour l’IA
              </label>
              <p className="text-xs text-[#6B7280]">
                S’applique à Facebook et Instagram : ajoutez une offre en cours, une session MICODÉ ou un lien prioritaire.
              </p>
              <textarea
                id="fb-custom-notes"
                rows={3}
                value={customNotes}
                onChange={(e) => setCustomNotes(e.target.value)}
                placeholder="Ex. Orienter les demandes de sites web vers https://mideessi.com/acces/contrat."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-sm text-[#111111] placeholder-[#9CA3AF] outline-none focus:bg-white focus:border-[#191970] resize-none transition-colors"
              />
              <div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => updateToggle({ custom_instructions: customNotes })}
                  className="px-4 py-2 rounded-full bg-[#191970] hover:bg-[#141560] disabled:opacity-50 text-white text-xs sm:text-sm font-medium transition-colors"
                >
                  Enregistrer les consignes
                </button>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-semibold text-[#111111]">Connexion Meta (Facebook + Instagram)</h3>

            <div className="divide-y divide-[#E5E7EB] text-sm">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">Page Facebook</span>
                <span className="font-medium text-[#111111] text-right">
                  {settings.page_name} ({settings.page_id})
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">Compte Instagram</span>
                <a
                  href={`https://www.instagram.com/${igUsername}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#191970] hover:underline text-right"
                >
                  <span>@{igUsername}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">ID Instagram Graph</span>
                <span className="font-mono text-xs text-[#4B5563]">{igAccountId}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">Jeton Meta permanent</span>
                <span className={readiness.has_page_token ? 'text-[#15803D] font-medium' : 'text-[#B45309] font-medium'}>
                  {readiness.has_page_token ? 'Connecté (FB + IG)' : 'À configurer'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">Moteur IA Gemini</span>
                <span className={readiness.has_gemini_key ? 'text-[#15803D] font-medium' : 'text-[#B91C1C] font-medium'}>
                  {readiness.has_gemini_key ? 'Actif' : 'Manquant'}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#4B5563]">Webhooks Meta</span>
                <span className={readiness.has_app_secret ? 'text-[#15803D] font-medium' : 'text-[#B45309] font-medium'}>
                  {readiness.has_app_secret ? 'Page feed + IG comments' : 'Non vérifiée'}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
              <div className="text-xs font-medium text-[#6B7280]">Adresse Webhook (Page feed &amp; Instagram comments)</div>
              <div className="flex items-center gap-2">
                <code className="flex-1 px-3 py-2 rounded-lg bg-[#FAFAFA] border border-[#E5E7EB] text-xs text-[#4B5563] truncate">
                  {readiness.webhook_url}
                </code>
                <button
                  type="button"
                  onClick={copyWebhook}
                  className="p-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#4B5563] hover:text-[#111111] transition-colors"
                  title="Copier l'URL Webhook"
                >
                  {copiedUrl ? <Check className="w-4 h-4 text-[#15803D]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Journal des commentaires */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="px-5 py-5 sm:px-6 border-b border-[#E5E7EB] flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h3 className="text-base font-semibold text-[#111111] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#191970]" />
            <span>Journal des commentaires</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="flex items-center gap-1 pr-2 border-r border-[#E5E7EB]">
              {[
                { id: 'all' as const, label: 'FB + IG' },
                { id: 'facebook' as const, label: `Facebook (${stats.facebook_count ?? 0})` },
                { id: 'instagram' as const, label: `Instagram (${stats.instagram_count ?? 0})` },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlatformFilter(p.id)}
                  className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${
                    platformFilter === p.id
                      ? 'bg-[#111111] text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111111]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {[
                { id: 'all' as const, label: `Tous (${replies.length})` },
                { id: 'needs_review' as const, label: `À valider (${stats.needs_review})` },
                { id: 'replied' as const, label: `Répondus (${stats.replied})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-colors ${
                    filter === tab.id
                      ? 'bg-[#191970] text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111111]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-[#6B7280]">Chargement…</div>
        ) : filteredReplies.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-1.5">
            <p className="text-sm font-medium text-[#111111]">Aucun commentaire dans cette vue</p>
            <p className="text-xs text-[#6B7280] max-w-md mx-auto">
              Les nouveaux commentaires publiés sur la Page Facebook Mideessi, vos publicités et @{igUsername} apparaissent ici automatiquement en temps réel et toutes les 3 minutes.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5E7EB]">
            {filteredReplies.map((row) => {
              const isIg = row.platform === 'instagram';
              const statusInfo = STATUS_META[row.status] ?? {
                label: row.status,
                badgeClass: 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]',
              };
              const classLabel = CLASSIFICATION_LABELS[row.classification] ?? row.classification;
              const authorLabel = row.author_name
                ? (isIg ? `@${row.author_name.replace(/^@/, '')}` : row.author_name)
                : (isIg ? 'Commentaire Instagram' : 'Commentaire Facebook');
              return (
                <div key={row.comment_id} className="p-5 sm:p-6 space-y-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isIg
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#EEF2FF] text-[#191970]'
                        }`}
                      >
                        {isIg ? 'Instagram' : 'Facebook'}
                      </span>
                      <span className="font-semibold text-[#111111]">{authorLabel}</span>
                      <span className="text-xs text-[#6B7280]">
                        {new Date(row.created_at).toLocaleString('fr-FR')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] text-xs font-medium">
                        {classLabel}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${statusInfo.badgeClass}`}>
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>

                  <p className="text-[#111111] leading-relaxed bg-[#FAFAFA] border border-[#E5E7EB] rounded-xl p-3.5">
                    « {row.comment_text} »
                  </p>

                  {row.public_reply_text && (row.status === 'replied' || row.status === 'manual_replied') && (
                    <div className="pl-4 border-l-2 border-[#191970] text-[#4B5563] space-y-1">
                      <div className="text-xs font-semibold text-[#191970]">
                        Réponse Mideessi{row.private_reply_sent ? ' + message privé envoyé' : ''}
                      </div>
                      <p className="text-sm text-[#111111] leading-relaxed">{row.public_reply_text}</p>
                    </div>
                  )}

                  {row.error_message && (
                    <div className="text-[#B91C1C] text-xs">Erreur : {row.error_message}</div>
                  )}

                  {(row.status === 'needs_review' || row.status === 'error') && (
                    <div className="space-y-3 pt-1">
                      {row.reason && <div className="text-[#B45309] text-xs">{row.reason}</div>}
                      <textarea
                        rows={2}
                        value={draftReplies[row.comment_id] ?? row.public_reply_text ?? ''}
                        onChange={(e) =>
                          setDraftReplies((prev) => ({ ...prev, [row.comment_id]: e.target.value }))
                        }
                        placeholder="Rédigez ou ajustez votre réponse publique Mideessi…"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-sm text-[#111111] outline-none focus:bg-white focus:border-[#191970] resize-none transition-colors"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleManualReply(row, true)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#191970] hover:bg-[#141560] text-white text-xs font-medium whitespace-nowrap transition-colors"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publier et envoyer un DM</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleManualReply(row, false)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] text-xs font-medium whitespace-nowrap transition-colors"
                        >
                          Publier uniquement
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleIgnore(row.comment_id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[#6B7280] hover:text-[#111111] hover:bg-[#F3F4F6] text-xs font-medium whitespace-nowrap transition-colors"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Ignorer</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
