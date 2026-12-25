import { useEffect, useState } from 'react';
import { ShieldCheck, Eye, Trash2, RefreshCw, CheckCircle2, FileText, ExternalLink } from 'lucide-react';
import { supabase, supabaseConfig } from '../../lib/supabase';
import { formatFcfa, buildWhatsAppAccesUrl } from '../../data/accesOffer';

interface AdminDossier {
  id: string;
  reference: string;
  pack_slug: string;
  pack_name: string;
  custom_site_type: string | null;
  selected_features: string[] | null;
  is_custom_quote: boolean;
  pricing_note: string | null;
  payment_mode: 'installment' | 'cash';
  total_price: number;
  upfront_amount: number;
  monthly_amount: number;
  installments_count: number;
  estimated_days: string;
  full_name: string;
  company_name: string | null;
  whatsapp_phone: string;
  email: string;
  city_neighborhood: string | null;
  desired_domain: string | null;
  project_brief: string;
  id_doc_type: string | null;
  id_doc_number: string | null;
  id_doc_front_path: string | null;
  id_doc_back_path: string | null;
  id_doc_deferred: boolean;
  contract_version: string;
  contract_hash_sha256: string;
  contract_accepted_at: string;
  contract_accepted_ip: string | null;
  signature_typed_name: string;
  signature_data_url: string | null;
  status: string;
  paid_installments: number;
  admin_notes: string | null;
  kyc_purge_due_at: string | null;
  kyc_purged_at: string | null;
  created_at: string;
}

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'commande_comptant', label: 'Commande Comptant (50/50)' },
  { value: 'attente_piece', label: 'En attente de pièce' },
  { value: 'soumis_attente_paiement', label: 'Signé · Attente 1er versement' },
  { value: 'premier_versement_recu', label: '1er versement reçu' },
  { value: 'en_production', label: 'En production' },
  { value: 'apercu_envoye', label: 'Aperçu envoyé' },
  { value: 'en_ligne', label: 'Site en ligne' },
  { value: 'solde_complet', label: 'Soldé & transféré' },
  { value: 'suspendu', label: 'Suspendu (retard)' },
  { value: 'annule', label: 'Annulé' },
];

async function callAccesAdmin(payload: Record<string, unknown>) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) throw new Error('Session administrateur expirée.');

  const res = await fetch(`${supabaseConfig.url}/functions/v1/acces-dossier`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: supabaseConfig.anonKey,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Erreur serveur ACCÈS');
  return data;
}

export default function AdminAccesDossiers() {
  const [dossiers, setDossiers] = useState<AdminDossier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<AdminDossier | null>(null);
  const [kycUrls, setKycUrls] = useState<{ frontUrl: string | null; backUrl: string | null } | null>(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadDossiers = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await callAccesAdmin({ action: 'admin_list' });
      setDossiers((data.dossiers ?? []) as AdminDossier[]);
    } catch (err: any) {
      setError(err?.message || 'Erreur de chargement.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDossiers();
  }, []);

  const handleOpenKyc = async (dossier: AdminDossier) => {
    setKycLoading(true);
    setKycUrls(null);
    setError('');
    try {
      const data = await callAccesAdmin({ action: 'admin_sign_kyc', dossier_id: dossier.id });
      setKycUrls({ frontUrl: data.frontUrl ?? null, backUrl: data.backUrl ?? null });
    } catch (err: any) {
      setError(err?.message || 'Impossible d’ouvrir la pièce signée.');
    } finally {
      setKycLoading(false);
    }
  };

  const handleStatusChange = async (dossier: AdminDossier, status: string, paidInstallments?: number) => {
    setSaving(true);
    setError('');
    try {
      const data = await callAccesAdmin({
        action: 'admin_update_status',
        dossier_id: dossier.id,
        status,
        paid_installments: paidInstallments ?? dossier.paid_installments,
      });
      const updated = data.dossier as AdminDossier;
      setDossiers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (selected?.id === updated.id) setSelected(updated);
    } catch (err: any) {
      setError(err?.message || 'Mise à jour impossible.');
    } finally {
      setSaving(false);
    }
  };

  const handlePurgeKyc = async (dossier: AdminDossier) => {
    if (!confirm(`Purger définitivement la copie de pièce d’identité de ${dossier.reference} (APDP) ?`)) return;
    setSaving(true);
    setError('');
    try {
      const data = await callAccesAdmin({ action: 'admin_purge_kyc', dossier_id: dossier.id });
      const updated = data.dossier as AdminDossier;
      setDossiers((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (selected?.id === updated.id) setSelected(updated);
      setKycUrls(null);
    } catch (err: any) {
      setError(err?.message || 'Purge impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-gold)]">
            <ShieldCheck className="w-4 h-4" />
            Dossiers contractuels MIDEESSI ACCÈS (APDP)
          </div>
          <h2 className="text-lg font-black text-white mt-1">
            Contrats signés, pièces filigranées &amp; suivi des tranches
          </h2>
        </div>
        <button
          type="button"
          onClick={loadDossiers}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualiser
        </button>
      </div>

      {error && (
        <div className="rounded-xl p-3.5 bg-red-500/15 border border-red-500/30 text-xs text-red-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs text-gray-400">Chargement des dossiers ACCÈS…</div>
      ) : dossiers.length === 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-gray-500 mx-auto" />
          <div className="text-sm font-bold text-white">Aucun dossier ACCÈS enregistré pour le moment</div>
          <p className="text-xs text-gray-400">
            Les contrats signés depuis <code className="text-[var(--brand-gold)]">/acces/contrat</code> apparaîtront automatiquement ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Liste des dossiers */}
          <div className="lg:col-span-5 space-y-2.5">
            {dossiers.map((d) => {
              const isSelected = selected?.id === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setSelected(d);
                    setKycUrls(null);
                  }}
                  className={`w-full text-left rounded-2xl p-4 border transition-all ${
                    isSelected
                      ? 'bg-white/10 border-[var(--brand-gold)]'
                      : 'bg-white/5 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-[var(--brand-gold)]">{d.reference}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-gray-200 font-semibold">
                      {STATUS_OPTIONS.find((s) => s.value === d.status)?.label ?? d.status}
                    </span>
                  </div>
                  <div className="font-bold text-sm text-white mt-1.5">
                    {d.full_name} {d.company_name ? `· ${d.company_name}` : ''}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {d.payment_mode === 'cash' ? 'Comptant' : 'ACCÈS 3x'} · {d.pack_name} · Démarrage {formatFcfa(d.upfront_amount)} · {d.paid_installments}/{d.installments_count}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Panneau détail dossier */}
          <div className="lg:col-span-7">
            {!selected ? (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-10 text-center text-xs text-gray-400">
                Sélectionnez un dossier à gauche pour inspecter le contrat, la pièce filigranée et mettre à jour son statut.
              </div>
            ) : (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-white/10">
                  <div>
                    <div className="font-mono text-[var(--brand-gold)] font-bold">{selected.reference}</div>
                    <h3 className="text-lg font-black text-white mt-0.5">{selected.full_name}</h3>
                    <div className="text-gray-400">
                      {selected.email} · {selected.whatsapp_phone}
                      {selected.city_neighborhood ? ` · ${selected.city_neighborhood}` : ''}
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppAccesUrl(
                      `Bonjour ${selected.full_name}, concernant votre dossier MIDEESSI ACCÈS (${selected.reference} - ${selected.pack_name}) : `
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500/20 text-emerald-300 font-bold hover:bg-emerald-500/30"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Contacter sur WhatsApp
                  </a>
                </div>

                {/* Brief & Montants */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-1">
                    <div className="text-gray-400">Prestation &amp; Échéancier</div>
                    <div className="font-bold text-white">{selected.pack_name} ({selected.estimated_days})</div>
                    <div className="text-[var(--brand-gold)] font-bold">
                      1er versement : {formatFcfa(selected.upfront_amount)} / Total {formatFcfa(selected.total_price)}
                    </div>
                    {selected.desired_domain && <div className="text-gray-300">Domaine souhaité : {selected.desired_domain}</div>}
                  </div>
                  <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-1">
                    <div className="text-gray-400">Preuve légale horodatée</div>
                    <div className="text-white">Signé le {new Date(selected.contract_accepted_at).toLocaleString('fr-FR')}</div>
                    <div className="text-gray-300">Mention : {selected.signature_typed_name}</div>
                    <div className="font-mono text-[10px] text-gray-400 break-all">
                      SHA-256 : {selected.contract_hash_sha256.slice(0, 28)}… (IP: {selected.contract_accepted_ip || 'n/a'})
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-gray-400 font-semibold">Brief projet &amp; fonctionnalités</div>
                    {selected.is_custom_quote && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-200 font-semibold text-[11px]">
                        Tarif à confirmer selon options
                      </span>
                    )}
                  </div>
                  {selected.custom_site_type && (
                    <div className="text-white font-semibold">Type spécifique : {selected.custom_site_type}</div>
                  )}
                  {Array.isArray(selected.selected_features) && selected.selected_features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selected.selected_features.map((feat) => (
                        <span key={feat} className="px-2 py-0.5 rounded-full bg-white/10 text-gray-200 text-[11px]">
                          {feat}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-gray-200 leading-relaxed">{selected.project_brief}</p>
                </div>

                {/* Pièce d'identité KYC (uniquement en mode ACCÈS échelonné) */}
                {selected.payment_mode === 'cash' ? (
                  <div className="p-4 rounded-xl bg-black/30 border border-white/10 text-gray-300">
                    Paiement comptant (50 % démarrage + 50 % livraison) — aucune pièce d’identité requise.
                  </div>
                ) : (
                <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">Pièce d’identité ({selected.id_doc_type || 'Non déposée'})</div>
                      <div className="text-gray-400">
                        {selected.kyc_purged_at
                          ? `Purgée APDP le ${new Date(selected.kyc_purged_at).toLocaleDateString('fr-FR')}`
                          : selected.id_doc_front_path
                          ? `N° ${selected.id_doc_number || '—'} · Stockée dans le coffre privé`
                          : 'Dépôt différé par le client'}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {selected.id_doc_front_path && !selected.kyc_purged_at && (
                        <>
                          <button
                            type="button"
                            disabled={kycLoading}
                            onClick={() => handleOpenKyc(selected)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold"
                          >
                            <Eye className="w-3.5 h-3.5 text-[var(--brand-gold)]" />
                            {kycLoading ? 'Signature URL…' : 'Voir pièce (60s)'}
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handlePurgeKyc(selected)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Purge APDP
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {kycUrls && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {kycUrls.frontUrl && (
                        <a href={kycUrls.frontUrl} target="_blank" rel="noopener noreferrer" className="block">
                          <div className="text-[11px] text-gray-400 mb-1">Recto (lien valide 60 s)</div>
                          <img src={kycUrls.frontUrl} alt="KYC Recto" className="w-full h-40 object-cover rounded-lg border border-white/15" />
                        </a>
                      )}
                      {kycUrls.backUrl && (
                        <a href={kycUrls.backUrl} target="_blank" rel="noopener noreferrer" className="block">
                          <div className="text-[11px] text-gray-400 mb-1">Verso (lien valide 60 s)</div>
                          <img src={kycUrls.backUrl} alt="KYC Verso" className="w-full h-40 object-cover rounded-lg border border-white/15" />
                        </a>
                      )}
                    </div>
                  )}

                  {selected.signature_data_url && (
                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[11px] text-gray-400 mb-1">Signature tactile enregistrée</div>
                      <img src={selected.signature_data_url} alt="Signature client" className="h-14 bg-white rounded px-2 py-1 border border-white/15" />
                    </div>
                  )}
                </div>
                )}

                {/* Pilotage Statut & Tranches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label className="block text-gray-400 mb-1.5 font-semibold">Statut du dossier</label>
                    <select
                      disabled={saving}
                      value={selected.status}
                      onChange={(e) => handleStatusChange(selected, e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/15 text-white font-semibold"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-gray-400 mb-1.5 font-semibold">Tranches encaissées</label>
                    <div className="flex gap-2">
                      {Array.from({ length: selected.installments_count + 1 }, (_, n) => n).map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            handleStatusChange(
                              selected,
                              n >= selected.installments_count
                                ? 'solde_complet'
                                : n >= 1 && (selected.status === 'soumis_attente_paiement' || selected.status === 'commande_comptant')
                                ? 'premier_versement_recu'
                                : selected.status,
                              n,
                            )
                          }
                          className={`flex-1 py-2 rounded-xl font-bold border ${
                            selected.paid_installments === n
                              ? 'bg-[var(--brand-gold)] text-[#09090B] border-[var(--brand-gold)]'
                              : 'bg-black/30 text-gray-300 border-white/15 hover:border-white/30'
                          }`}
                        >
                          {n}/{selected.installments_count}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {selected.kyc_purge_due_at && !selected.kyc_purged_at && (
                  <div className="inline-flex items-center gap-1.5 text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    Purge APDP programmée au plus tard le {new Date(selected.kyc_purge_due_at).toLocaleDateString('fr-FR')}.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
