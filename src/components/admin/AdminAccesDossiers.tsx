import { useEffect, useState } from 'react';
import { Eye, Trash2, RefreshCw, CheckCircle2, FileText, ExternalLink } from 'lucide-react';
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
  { value: 'soumis_attente_paiement', label: 'Signé — attente 1er versement' },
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement.');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Impossible d’ouvrir la pièce signée.');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Mise à jour impossible.');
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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Purge impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#111111]">
            Dossiers MIDEESSI ACCÈS
          </h2>
          <p className="text-sm text-[#4B5563]">
            Contrats signés, pièces filigranées (APDP) et suivi des échéances de paiement.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDossiers}
          className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto px-4 py-2.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#4B5563] ${loading ? 'animate-spin' : ''}`} />
          <span>Actualiser</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center text-sm text-[#6B7280]">Chargement des dossiers ACCÈS…</div>
      ) : dossiers.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-12 text-center space-y-2">
          <FileText className="w-9 h-9 text-[#9CA3AF] mx-auto" />
          <div className="text-sm font-semibold text-[#111111]">Aucun dossier ACCÈS enregistré</div>
          <p className="text-xs text-[#6B7280]">
            Les commandes et contrats signés depuis <code className="text-[#191970] font-medium">/acces/contrat</code> apparaîtront ici.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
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
                  className={`w-full text-left rounded-2xl p-4 border transition-colors ${
                    isSelected
                      ? 'bg-white border-[#191970] shadow-[0_2px_10px_rgba(25,25,112,0.08)]'
                      : 'bg-white border-[#E5E7EB] hover:border-[#9CA3AF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-semibold text-[#191970]">{d.reference}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3F4F6] text-[#4B5563] font-medium">
                      {STATUS_OPTIONS.find((s) => s.value === d.status)?.label ?? d.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-[#111111] mt-2">
                    {d.full_name}
                    {d.company_name ? ` — ${d.company_name}` : ''}
                  </div>
                  <div className="text-xs text-[#6B7280] mt-1">
                    {d.payment_mode === 'cash' ? 'Comptant' : 'ACCÈS 3x'} / {d.pack_name} / Démarrage {formatFcfa(d.upfront_amount)} ({d.paid_installments}/{d.installments_count})
                  </div>
                </button>
              );
            })}
          </div>

          {/* Panneau détail dossier */}
          <div className="lg:col-span-7">
            {!selected ? (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-12 text-center text-sm text-[#6B7280]">
                Sélectionnez un dossier à gauche pour consulter le contrat, la pièce d’identité et mettre à jour son statut.
              </div>
            ) : (
              <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E5E7EB]">
                  <div>
                    <div className="font-mono text-xs text-[#191970] font-semibold">{selected.reference}</div>
                    <h3 className="text-lg font-bold text-[#111111] mt-0.5">{selected.full_name}</h3>
                    <div className="text-xs text-[#6B7280] mt-0.5">
                      {selected.email} / {selected.whatsapp_phone}
                      {selected.city_neighborhood ? ` / ${selected.city_neighborhood}` : ''}
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppAccesUrl(
                      `Bonjour ${selected.full_name}, concernant votre dossier MIDEESSI ACCÈS (${selected.reference} - ${selected.pack_name}) : `,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] text-xs font-medium hover:bg-[#DCFCE7] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Contacter sur WhatsApp</span>
                  </a>
                </div>

                {/* Brief & Montants */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                    <div className="text-[#6B7280] font-medium">Prestation &amp; échéancier</div>
                    <div className="font-semibold text-[#111111] text-sm">
                      {selected.pack_name} ({selected.estimated_days})
                    </div>
                    <div className="text-[#191970] font-semibold">
                      1er versement : {formatFcfa(selected.upfront_amount)} / Total {formatFcfa(selected.total_price)}
                    </div>
                    {selected.desired_domain && (
                      <div className="text-[#4B5563]">Domaine souhaité : {selected.desired_domain}</div>
                    )}
                  </div>

                  <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-1">
                    <div className="text-[#6B7280] font-medium">Preuve légale horodatée</div>
                    <div className="text-[#111111] font-medium">
                      Signé le {new Date(selected.contract_accepted_at).toLocaleString('fr-FR')}
                    </div>
                    <div className="text-[#4B5563]">Mention : {selected.signature_typed_name}</div>
                    <div className="font-mono text-[11px] text-[#6B7280] break-all">
                      SHA-256 : {selected.contract_hash_sha256.slice(0, 28)}… (IP : {selected.contract_accepted_ip || 'n/a'})
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[#6B7280] font-medium">Brief projet &amp; fonctionnalités</div>
                    {selected.is_custom_quote && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#191970] font-medium">
                        Tarif à confirmer selon options
                      </span>
                    )}
                  </div>
                  {selected.custom_site_type && (
                    <div className="text-[#111111] font-semibold">Type spécifique : {selected.custom_site_type}</div>
                  )}
                  {Array.isArray(selected.selected_features) && selected.selected_features.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selected.selected_features.map((feat) => (
                        <span key={feat} className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5E7EB] text-[#4B5563]">
                          {feat}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[#111111] text-sm leading-relaxed">{selected.project_brief}</p>
                </div>

                {/* Pièce d'identité KYC */}
                {selected.payment_mode === 'cash' ? (
                  <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-xs text-[#4B5563]">
                    Paiement comptant (50 % démarrage + 50 % livraison) — aucune pièce d’identité requise.
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[#111111]">
                          Pièce d’identité ({selected.id_doc_type || 'Non déposée'})
                        </div>
                        <div className="text-[#6B7280] mt-0.5">
                          {selected.kyc_purged_at
                            ? `Purgée APDP le ${new Date(selected.kyc_purged_at).toLocaleDateString('fr-FR')}`
                            : selected.id_doc_front_path
                            ? `N° ${selected.id_doc_number || '—'} — stockée dans le coffre privé`
                            : 'Dépôt différé par le client'}
                        </div>
                      </div>

                      {selected.id_doc_front_path && !selected.kyc_purged_at && (
                        <div className="flex flex-nowrap gap-2">
                          <button
                            type="button"
                            disabled={kycLoading}
                            onClick={() => handleOpenKyc(selected)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] font-medium whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#191970]" />
                            <span>{kycLoading ? 'Ouverture…' : 'Voir pièce (60s)'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handlePurgeKyc(selected)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#B91C1C] font-medium whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Purge APDP</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {kycUrls && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                        {kycUrls.frontUrl && (
                          <a href={kycUrls.frontUrl} target="_blank" rel="noopener noreferrer" className="block">
                            <div className="text-[11px] text-[#6B7280] mb-1">Recto (lien valide 60 s)</div>
                            <img src={kycUrls.frontUrl} alt="KYC Recto" className="w-full h-40 object-cover rounded-lg border border-[#E5E7EB]" />
                          </a>
                        )}
                        {kycUrls.backUrl && (
                          <a href={kycUrls.backUrl} target="_blank" rel="noopener noreferrer" className="block">
                            <div className="text-[11px] text-[#6B7280] mb-1">Verso (lien valide 60 s)</div>
                            <img src={kycUrls.backUrl} alt="KYC Verso" className="w-full h-40 object-cover rounded-lg border border-[#E5E7EB]" />
                          </a>
                        )}
                      </div>
                    )}

                    {selected.signature_data_url && (
                      <div className="pt-3 border-t border-[#E5E7EB]">
                        <div className="text-[11px] text-[#6B7280] mb-1.5">Signature tactile enregistrée</div>
                        <img
                          src={selected.signature_data_url}
                          alt="Signature client"
                          className="h-14 bg-white rounded-lg px-2 py-1 border border-[#E5E7EB]"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Pilotage Statut & Tranches */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#E5E7EB] text-xs">
                  <div>
                    <label className="block text-[#4B5563] mb-1.5 font-medium">Statut du dossier</label>
                    <select
                      disabled={saving}
                      value={selected.status}
                      onChange={(e) => handleStatusChange(selected, e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] border border-[#E5E7EB] text-sm text-[#111111] font-medium focus:bg-white focus:border-[#191970] outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[#4B5563] mb-1.5 font-medium">Tranches encaissées</label>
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
                                : n >= 1 &&
                                  (selected.status === 'soumis_attente_paiement' || selected.status === 'commande_comptant')
                                ? 'premier_versement_recu'
                                : selected.status,
                              n,
                            )
                          }
                          className={`flex-1 py-2.5 rounded-xl font-semibold border transition-colors ${
                            selected.paid_installments === n
                              ? 'bg-[#191970] text-white border-[#191970]'
                              : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#191970]'
                          }`}
                        >
                          {n}/{selected.installments_count}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {selected.kyc_purge_due_at && !selected.kyc_purged_at && (
                  <div className="inline-flex items-center gap-1.5 text-xs text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Purge APDP programmée au plus tard le {new Date(selected.kyc_purge_due_at).toLocaleDateString('fr-FR')}.
                    </span>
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
