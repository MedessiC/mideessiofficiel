import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Printer,
  Upload,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import SEO from '../components/SEO';
import { useAuth } from '../contexts/AuthContext';
import { supabase, supabaseConfig } from '../lib/supabase';
import { persistRedirectTarget } from '../utils/authRedirect';
import { processKycFileWithWatermark } from '../utils/kycWatermark';
import {
  ACCES_CONTRACT_VERSION,
  ACCES_SELECTOR_ORDER,
  ACCES_PACKS,
  ACCES_WHATSAPP_DISPLAY,
  type AccesPackSlug,
  type AccesPaymentMode,
  buildAccesContractArticles,
  buildCanonicalContractText,
  buildWhatsAppAccesUrl,
  computeAccesEstimate,
  formatFcfa,
  resolveAccesPack,
} from '../data/accesOffer';

type FlowStep = 'contract' | 'auth' | 'dossier' | 'confirmed';
type DocType = 'CIP' | 'CNI' | 'Passeport';

interface SavedDossier {
  id: string;
  reference: string;
  pack_slug: string;
  pack_name: string;
  custom_site_type: string | null;
  selected_features: string[] | null;
  is_custom_quote: boolean;
  pricing_note: string | null;
  payment_mode: AccesPaymentMode;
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
  id_doc_type: DocType | null;
  id_doc_number: string | null;
  id_doc_front_path: string | null;
  id_doc_deferred: boolean;
  contract_version: string;
  contract_hash_sha256: string;
  contract_accepted_at: string;
  signature_typed_name: string;
  signature_data_url: string | null;
  status: string;
  created_at: string;
}

const DRAFT_KEY = 'mideessi_acces_contract_draft_v3';

interface LocalDraft {
  packSlug: AccesPackSlug;
  payMode: AccesPaymentMode;
  customSiteType: string;
  contractAccepted: boolean;
  fullName: string;
  companyName: string;
  whatsappPhone: string;
  contactEmail: string;
  cityNeighborhood: string;
  desiredDomain: string;
  projectBrief: string;
  idDocType: DocType;
  idDocNumber: string;
  idDocDeferred: boolean;
  acceptedOwnership: boolean;
  acceptedApdp: boolean;
  acceptedCashTerms: boolean;
  signatureTyped: string;
}

function readDraft(): Partial<LocalDraft> {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Partial<LocalDraft>) : {};
  } catch {
    return {};
  }
}

function saveDraft(draft: LocalDraft) {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage quota
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

export default function AccesContratPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, session, profile, signIn, signUp, signInWithProvider } = useAuth();

  const initialDraft = useMemo(() => readDraft(), []);
  const urlPack = searchParams.get('pack');
  const urlMode = searchParams.get('mode');
  const urlCustomType = searchParams.get('customType');
  const urlAccepted = searchParams.get('accepted') === '1';

  const initialPayMode: AccesPaymentMode =
    urlMode === 'cash' ? 'cash' : urlMode === 'installment' ? 'installment' : initialDraft.payMode ?? 'installment';
  const resumeAccepted = Boolean(
    initialPayMode === 'installment' && (urlAccepted || (!urlPack && initialDraft.contractAccepted)),
  );

  const [packSlug, setPackSlug] = useState<AccesPackSlug>(() =>
    urlPack ? resolveAccesPack(urlPack).slug : initialDraft.packSlug ?? 'e-commerce',
  );
  const [payMode, setPayMode] = useState<AccesPaymentMode>(initialPayMode);
  const [customSiteType, setCustomSiteType] = useState<string>(
    () => urlCustomType?.trim() || initialDraft.customSiteType || '',
  );
  const [contractAccepted, setContractAccepted] = useState<boolean>(resumeAccepted);

  const [step, setStep] = useState<FlowStep>(() => {
    if (resumeAccepted) {
      return user ? 'dossier' : 'auth';
    }
    return 'contract';
  });

  // Auth inline state (Étape 2 - Parcours ACCÈS)
  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Formulaire projet (partagé entre Comptant express et ACCÈS dossier)
  const [fullName, setFullName] = useState(initialDraft.fullName ?? '');
  const [companyName, setCompanyName] = useState(initialDraft.companyName ?? '');
  const [whatsappPhone, setWhatsappPhone] = useState(initialDraft.whatsappPhone ?? '');
  const [contactEmail, setContactEmail] = useState(initialDraft.contactEmail ?? '');
  const [cityNeighborhood, setCityNeighborhood] = useState(initialDraft.cityNeighborhood ?? '');
  const [desiredDomain, setDesiredDomain] = useState(initialDraft.desiredDomain ?? '');
  const [projectBrief, setProjectBrief] = useState(initialDraft.projectBrief ?? '');
  const [acceptedCashTerms, setAcceptedCashTerms] = useState<boolean>(Boolean(initialDraft.acceptedCashTerms));
  const [websiteTrap, setWebsiteTrap] = useState('');

  // Champs spécifiques ACCÈS (Pièce APDP + double case + signature)
  const [idDocType, setIdDocType] = useState<DocType>(initialDraft.idDocType ?? 'CIP');
  const [idDocNumber, setIdDocNumber] = useState(initialDraft.idDocNumber ?? '');
  const [idDocDeferred, setIdDocDeferred] = useState<boolean>(Boolean(initialDraft.idDocDeferred));
  const [acceptedOwnership, setAcceptedOwnership] = useState<boolean>(Boolean(initialDraft.acceptedOwnership));
  const [acceptedApdp, setAcceptedApdp] = useState<boolean>(Boolean(initialDraft.acceptedApdp));
  const [signatureTyped, setSignatureTyped] = useState(initialDraft.signatureTyped ?? '');

  // KYC uploads (bucket privé)
  const [frontPath, setFrontPath] = useState<string | null>(null);
  const [frontPreview, setFrontPreview] = useState<string | null>(null);
  const [frontMeta, setFrontMeta] = useState<string>('');
  const [backPath, setBackPath] = useState<string | null>(null);
  const [backPreview, setBackPreview] = useState<string | null>(null);
  const [backMeta, setBackMeta] = useState<string>('');
  const [uploadingSide, setUploadingSide] = useState<'front' | 'back' | null>(null);

  // Signature tactile canvas (encre noire sur fond blanc)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [hasSignatureStroke, setHasSignatureStroke] = useState(false);

  // Soumission & Résultat
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedDossier, setSubmittedDossier] = useState<SavedDossier | null>(null);
  const [myDossiers, setMyDossiers] = useState<SavedDossier[]>([]);

  const pack = ACCES_PACKS[packSlug];
  const estimate = useMemo(
    () => computeAccesEstimate(pack, payMode, [], customSiteType),
    [pack, payMode, customSiteType],
  );
  const cashUpfront50 = Math.round(pack.totalPrice * 0.5);
  const contractArticles = useMemo(
    () =>
      buildAccesContractArticles(
        pack,
        'installment',
        fullName || profile?.full_name || undefined,
        desiredDomain || undefined,
        [],
        customSiteType,
      ),
    [pack, fullName, profile?.full_name, desiredDomain, customSiteType],
  );

  useEffect(() => {
    if (profile?.full_name && !fullName) setFullName(profile.full_name);
    if (profile?.phone && !whatsappPhone) setWhatsappPhone(profile.phone);
    if (user?.email && !contactEmail) setContactEmail(user.email);
    if (profile?.full_name && !signatureTyped) setSignatureTyped(profile.full_name);
  }, [profile, user?.email]);

  useEffect(() => {
    if (payMode === 'installment' && user && contractAccepted && step === 'auth') {
      setStep('dossier');
    }
  }, [payMode, user, contractAccepted, step]);

  useEffect(() => {
    if (step === 'confirmed') return;
    saveDraft({
      packSlug,
      payMode,
      customSiteType,
      contractAccepted,
      fullName,
      companyName,
      whatsappPhone,
      contactEmail,
      cityNeighborhood,
      desiredDomain,
      projectBrief,
      idDocType,
      idDocNumber,
      idDocDeferred,
      acceptedOwnership,
      acceptedApdp,
      acceptedCashTerms,
      signatureTyped,
    });
  }, [
    step,
    packSlug,
    payMode,
    customSiteType,
    contractAccepted,
    fullName,
    companyName,
    whatsappPhone,
    contactEmail,
    cityNeighborhood,
    desiredDomain,
    projectBrief,
    idDocType,
    idDocNumber,
    idDocDeferred,
    acceptedOwnership,
    acceptedApdp,
    acceptedCashTerms,
    signatureTyped,
  ]);

  useEffect(() => {
    const loadMine = async () => {
      if (!session?.access_token || !supabaseConfig.url) return;
      try {
        const res = await fetch(`${supabaseConfig.url}/functions/v1/acces-dossier`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseConfig.anonKey,
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ action: 'list_mine' }),
        });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.dossiers)) setMyDossiers(data.dossiers);
        }
      } catch {
        // non-blocking
      }
    };
    loadMine();
  }, [session?.access_token, submittedDossier?.id]);

  const handleModeSwitch = (nextMode: AccesPaymentMode) => {
    setFormError('');
    setPayMode(nextMode);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('pack', packSlug);
    nextParams.set('mode', nextMode);
    nextParams.delete('accepted');
    setSearchParams(nextParams, { replace: true });
    if (step !== 'confirmed') {
      setStep('contract');
    }
  };

  const buildCurrentQueryString = (accepted: boolean) => {
    const nextParams = new URLSearchParams();
    nextParams.set('pack', packSlug);
    nextParams.set('mode', payMode);
    if (customSiteType.trim()) nextParams.set('customType', customSiteType.trim());
    if (accepted) nextParams.set('accepted', '1');
    return nextParams;
  };

  const handleAcceptContract = () => {
    setContractAccepted(true);
    setSearchParams(buildCurrentQueryString(true), { replace: true });
    setStep(user ? 'dossier' : 'auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    setAuthBusy(true);
    persistRedirectTarget(`/acces/contrat?${buildCurrentQueryString(true).toString()}`);
    const { error } = await signInWithProvider('google');
    if (error) {
      setAuthError(error);
      setAuthBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      if (authTab === 'login') {
        const { error } = await signIn(authEmail, authPassword);
        if (error) setAuthError(error);
      } else {
        if (authFullName.trim().length < 3) {
          setAuthError('Indiquez votre nom et prénoms complets.');
          setAuthBusy(false);
          return;
        }
        const baseUser = (authEmail.split('@')[0] || 'client').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 18);
        const generatedUsername = `${baseUser}${Math.floor(100 + Math.random() * 899)}`;
        const { error } = await signUp(
          authEmail,
          authPassword,
          generatedUsername,
          authFullName.trim(),
          'Bénin',
          authPhone.trim() || undefined,
        );
        if (error) {
          setAuthError(error);
        } else {
          if (!fullName) setFullName(authFullName.trim());
          if (!whatsappPhone && authPhone.trim()) setWhatsappPhone(authPhone.trim());
          if (!contactEmail) setContactEmail(authEmail.trim());
          if (!signatureTyped) setSignatureTyped(authFullName.trim());
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleKycFile = async (side: 'front' | 'back', file: File | null) => {
    if (!file || !user) return;
    setFormError('');
    setUploadingSide(side);
    try {
      const processed = await processKycFileWithWatermark(file);
      const storagePath = `${user.id}/${Date.now()}_${side}.${processed.extension}`;

      const { error: uploadErr } = await supabase.storage
        .from('acces-kyc-documents')
        .upload(storagePath, processed.blob, {
          contentType: processed.contentType,
          upsert: true,
        });

      if (uploadErr) {
        throw new Error(uploadErr.message || 'Impossible de téléverser la pièce pour le moment.');
      }

      const metaLabel = processed.watermarked
        ? `Filigrane APDP appliqué · ${processed.sizeKb} Ko`
        : `PDF sécurisé · ${processed.sizeKb} Ko`;

      if (side === 'front') {
        setFrontPath(storagePath);
        setFrontPreview(processed.previewUrl);
        setFrontMeta(metaLabel);
        setIdDocDeferred(false);
      } else {
        setBackPath(storagePath);
        setBackPreview(processed.previewUrl);
        setBackMeta(metaLabel);
      }
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors du traitement de la pièce d’identité.');
    } finally {
      setUploadingSide(null);
    }
  };

  const getCanvasPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pos = getCanvasPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const pos = getCanvasPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasSignatureStroke(true);
  };

  const handleSigUp = () => {
    drawingRef.current = false;
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignatureStroke(false);
  };

  // Soumission rapide Comptant (sans compte obligatoire ni pièce d'identité)
  const handleCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const resolvedEmail = (contactEmail || user?.email || '').trim();
    if (fullName.trim().length < 3) {
      setFormError('Indiquez votre nom et prénoms complets.');
      return;
    }
    if (whatsappPhone.replace(/\D/g, '').length < 8) {
      setFormError('Indiquez un numéro WhatsApp actif valide.');
      return;
    }
    if (!resolvedEmail || !resolvedEmail.includes('@')) {
      setFormError('Indiquez une adresse email valide.');
      return;
    }
    if (packSlug === 'sur-mesure' && customSiteType.trim().length < 3) {
      setFormError('Précisez le type de site spécifique souhaité (ex. assurance, immobilier, réservation…).');
      return;
    }
    if (projectBrief.trim().length < 10) {
      setFormError('Décrivez brièvement votre activité et les fonctionnalités attendues (10 caractères min.).');
      return;
    }
    if (!acceptedCashTerms) {
      setFormError('Veuillez cocher l’acceptation des conditions de prestation.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        apikey: supabaseConfig.anonKey,
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await fetch(`${supabaseConfig.url}/functions/v1/acces-dossier`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'submit_cash',
          website_trap: websiteTrap,
          pack_slug: pack.slug,
          custom_site_type: customSiteType.trim() || null,
          full_name: fullName.trim(),
          company_name: companyName.trim() || null,
          whatsapp_phone: whatsappPhone.trim(),
          email: resolvedEmail,
          city_neighborhood: cityNeighborhood.trim() || null,
          desired_domain: desiredDomain.trim() || null,
          project_brief: projectBrief.trim(),
          accepted_cash_terms: true,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dossier) {
        throw new Error(data.error || 'Impossible d’enregistrer votre commande pour le moment.');
      }

      clearDraft();
      setSubmittedDossier(data.dossier as SavedDossier);
      setStep('confirmed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors de l’envoi de votre commande.');
    } finally {
      setSubmitting(false);
    }
  };

  // Soumission complète Offre ACCÈS (3 tranches — compte + contrat + pièce APDP + signature)
  const handleAccesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user || !session?.access_token) {
      setStep('auth');
      return;
    }
    if (fullName.trim().length < 3) {
      setFormError('Indiquez votre nom et prénoms complets tels que sur votre pièce d’identité.');
      return;
    }
    if (whatsappPhone.replace(/\D/g, '').length < 8) {
      setFormError('Indiquez un numéro WhatsApp béninois ou international valide.');
      return;
    }
    if (packSlug === 'sur-mesure' && customSiteType.trim().length < 3) {
      setFormError('Précisez le type de site spécifique souhaité (ex. assurance, immobilier, réservation…).');
      return;
    }
    if (projectBrief.trim().length < 10) {
      setFormError('Décrivez brièvement votre activité et les fonctionnalités attendues (10 caractères min.).');
      return;
    }
    if (!idDocDeferred && (!idDocNumber.trim() || !frontPath)) {
      setFormError(
        'Ajoutez le numéro et la photo recto de votre pièce d’identité, ou cochez « Déposer ma pièce plus tard ».',
      );
      return;
    }
    if (!acceptedOwnership || !acceptedApdp) {
      setFormError('Veuillez cocher les deux cases d’engagement et de conformité APDP.');
      return;
    }
    if (signatureTyped.trim().length < 3) {
      setFormError('Saisissez votre nom complet sous la zone de signature pour confirmer « Lu et approuvé ».');
      return;
    }

    setSubmitting(true);
    try {
      const signatureDataUrl =
        hasSignatureStroke && canvasRef.current ? canvasRef.current.toDataURL('image/png') : null;
      const canonicalText = buildCanonicalContractText(
        pack,
        'installment',
        fullName.trim(),
        desiredDomain.trim(),
        [],
        customSiteType.trim(),
      );

      const res = await fetch(`${supabaseConfig.url}/functions/v1/acces-dossier`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseConfig.anonKey,
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          action: 'submit',
          pack_slug: pack.slug,
          payment_mode: 'installment',
          custom_site_type: customSiteType.trim() || null,
          selected_features: [],
          full_name: fullName.trim(),
          company_name: companyName.trim() || null,
          whatsapp_phone: whatsappPhone.trim(),
          email: user.email || '',
          city_neighborhood: cityNeighborhood.trim() || null,
          desired_domain: desiredDomain.trim() || null,
          project_brief: projectBrief.trim(),
          id_doc_type: idDocDeferred ? null : idDocType,
          id_doc_number: idDocDeferred ? null : idDocNumber.trim(),
          id_doc_front_path: idDocDeferred ? null : frontPath,
          id_doc_back_path: idDocDeferred ? null : backPath,
          id_doc_deferred: idDocDeferred,
          contract_version: ACCES_CONTRACT_VERSION,
          contract_text: canonicalText,
          accepted_terms_ownership: true,
          accepted_apdp: true,
          signature_typed_name: signatureTyped.trim(),
          signature_data_url: signatureDataUrl,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dossier) {
        throw new Error(data.error || 'Impossible d’enregistrer votre dossier pour le moment.');
      }

      clearDraft();
      setSubmittedDossier(data.dossier as SavedDossier);
      setStep('confirmed');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors de la validation du dossier.');
    } finally {
      setSubmitting(false);
    }
  };

  const isCashMode = payMode === 'cash';
  const stepIndex = isCashMode
    ? step === 'confirmed'
      ? 2
      : 1
    : step === 'contract'
    ? 1
    : step === 'auth'
    ? 2
    : step === 'dossier'
    ? 3
    : 4;

  const progressSteps = isCashMode
    ? [
        { n: 1, label: 'Votre commande' },
        { n: 2, label: 'Confirmation' },
      ]
    : [
        { n: 1, label: 'Contrat ACCÈS' },
        { n: 2, label: 'Connexion' },
        { n: 3, label: 'Dossier & Pièce' },
        { n: 4, label: 'Validation' },
      ];

  const confirmWhatsAppUrl = submittedDossier
    ? buildWhatsAppAccesUrl(
        submittedDossier.payment_mode === 'cash'
          ? `Bonjour MIDEESSI, je viens de passer une commande Comptant (Réf. ${submittedDossier.reference}) pour ${submittedDossier.pack_name}. Pouvez-vous me confirmer le devis final et les modalités de démarrage ?`
          : `Bonjour MIDEESSI, je viens de signer mon contrat MIDEESSI ACCÈS (Réf. ${submittedDossier.reference}) pour ${submittedDossier.pack_name}${
              submittedDossier.is_custom_quote
                ? ' (confirmation du tarif final selon mes fonctionnalités avant le 1er versement)'
                : ` (1er versement ${formatFcfa(submittedDossier.upfront_amount)})`
            }. Pouvez-vous finaliser le démarrage avec moi ?`,
      )
    : buildWhatsAppAccesUrl('Bonjour MIDEESSI, j’ai une question pour commander mon site web.');

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111111] placeholder-[#9CA3AF] focus:border-[#191970] outline-none transition-colors';

  const selectorBar = (
    <div className="border-y border-[#E5E7EB] py-4 space-y-3.5">
      <div className="flex flex-col gap-3">
        {/* Ligne 1 : 5 types de sites sur 1 seule ligne propre (zéro coupure desktop & mobile) */}
        <div className="flex flex-nowrap items-center gap-4 sm:gap-6 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ACCES_SELECTOR_ORDER.map((slug) => {
            const p = ACCES_PACKS[slug];
            const active = slug === packSlug;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => setPackSlug(slug)}
                className="whitespace-nowrap shrink-0 pb-1 text-xs sm:text-sm font-medium transition-colors border-b-2"
                style={{
                  color: active ? '#191970' : '#6B7280',
                  borderColor: active ? '#191970' : 'transparent',
                  fontWeight: active ? 600 : 500,
                }}
              >
                {p.pillLabel}
              </button>
            );
          })}
        </div>

        {/* Ligne 2 : Choix du parcours (séparé proprement de la ligne 1) */}
        <div className="flex flex-nowrap items-center gap-6 pt-2 border-t border-[#F3F4F6] text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => handleModeSwitch('installment')}
            className="whitespace-nowrap pb-1 transition-colors border-b-2"
            style={{
              color: payMode === 'installment' ? '#111111' : '#6B7280',
              borderColor: payMode === 'installment' ? '#111111' : 'transparent',
              fontWeight: payMode === 'installment' ? 600 : 500,
            }}
          >
            Offre ACCÈS (3x)
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('cash')}
            className="whitespace-nowrap pb-1 transition-colors border-b-2"
            style={{
              color: payMode === 'cash' ? '#111111' : '#6B7280',
              borderColor: payMode === 'cash' ? '#111111' : 'transparent',
              fontWeight: payMode === 'cash' ? 600 : 500,
            }}
          >
            Payer comptant
          </button>
        </div>
      </div>

      {packSlug === 'sur-mesure' && (
        <div className="pt-1">
          <input
            type="text"
            value={customSiteType}
            onChange={(e) => setCustomSiteType(e.target.value)}
            placeholder="Précisez votre type de site spécifique (ex. assurance, immobilier, réservation, école…)"
            className={inputClass}
          />
        </div>
      )}
    </div>
  );

  return (
    <div
      style={{
        backgroundColor: 'var(--color-bg-white)',
        color: 'var(--color-text-primary)',
      }}
      className="min-h-screen pt-24 pb-24"
    >
      <SEO
        title="Commander votre site web — Paiement comptant ou Offre MIDEESSI ACCÈS"
        description="Commandez votre site web MIDEESSI : parcours rapide en paiement comptant sans pièce d'identité, ou Offre MIDEESSI ACCÈS en 3 tranches avec contrat sécurisé."
      />

      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-10">
        {/* Retour & Progression épurée (zéro carte, zéro badge) */}
        <div className="space-y-6">
          <Link
            to="/acces"
            className="m-btn-ghost text-xs font-medium text-[#4B5563] hover:text-[#191970]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Retour à l’offre MIDEESSI ACCÈS
          </Link>

          <div
            className={`grid gap-3 text-xs ${isCashMode ? 'grid-cols-2 max-w-md' : 'grid-cols-4'}`}
          >
            {progressSteps.map((s) => {
              const active = stepIndex === s.n;
              const done = stepIndex > s.n;
              return (
                <div key={s.n} className="space-y-1.5">
                  <div
                    className="h-[2px] transition-colors"
                    style={{
                      backgroundColor: active ? '#191970' : done ? '#111111' : '#E5E7EB',
                    }}
                  />
                  <div
                    className="truncate font-medium"
                    style={{
                      color: active ? '#191970' : done ? '#111111' : '#9CA3AF',
                    }}
                  >
                    {s.n}. {s.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════════
            PARCOURS 1 : PAIEMENT COMPTANT (RAPIDE · SANS PIÈCE · SANS COMPTE)
        ════════════════════════════════════════════════════════════════ */}
        {isCashMode && step !== 'confirmed' && (
          <form onSubmit={handleCashSubmit} className="space-y-9">
            <header className="space-y-3">
              <span className="m-label mb-0">Commande Comptant · Livraison prioritaire</span>
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(26px, 4.4vw, 40px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
              >
                Commander votre site web
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Parcours direct sans création de compte ni pièce d’identité : 50 % au démarrage et 50 % à la livraison (ou paiement intégral), avec transfert 100 % des accès dès mise en ligne.
              </p>
            </header>

            {selectorBar}

            {formError && (
              <div className="py-3 px-4 border-l-2 border-red-600 bg-red-50/60 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            {/* Honeypot anti-bot invisible */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteTrap}
              onChange={(e) => setWebsiteTrap(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#191970]">1. Vos coordonnées</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Nom et prénoms complets *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Kossi Arnaud MENSAH"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Entreprise ou marque (optionnel)
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex. Maison Sika SARL"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Numéro WhatsApp actif *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    placeholder="+229 01 9X XX XX XX"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Adresse email *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="vous@entreprise.com"
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-8 border-t border-[#E5E7EB]">
              <h2 className="text-sm font-semibold text-[#191970]">2. Votre projet ({pack.name})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Ville et quartier (optionnel)
                  </label>
                  <input
                    type="text"
                    value={cityNeighborhood}
                    onChange={(e) => setCityNeighborhood(e.target.value)}
                    placeholder="Ex. Cotonou, Haie Vive"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Nom de domaine souhaité (optionnel)
                  </label>
                  <input
                    type="text"
                    value={desiredDomain}
                    onChange={(e) => setDesiredDomain(e.target.value)}
                    placeholder={`Ex. ${pack.exampleDomain}`}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1.5">
                  Décrivez votre activité et les fonctionnalités souhaitées *
                </label>
                <textarea
                  required
                  rows={4}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  placeholder="Expliquez brièvement votre activité, les pages ou fonctionnalités attendues afin que nous confirmions votre devis définitif."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </section>

            <section className="space-y-5 pt-8 border-t border-[#E5E7EB]">
              <div className="text-xs sm:text-sm text-[#4B5563] space-y-1.5 leading-relaxed">
                <p>
                  <strong className="text-[#111111]">Tarif de référence :</strong> à partir de {formatFcfa(pack.totalPrice)} (acompte indicatif 50 % soit {formatFcfa(cashUpfront50)} au démarrage + 50 % à la livraison, ajustable selon vos fonctionnalités).
                </p>
                <p>
                  <strong className="text-[#111111]">Livraison &amp; propriété :</strong> 2 séries de retouches incluses avant mise en ligne · transfert intégral de tous les accès (code source, hébergement, domaine) dès le règlement final.
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedCashTerms}
                  onChange={(e) => setAcceptedCashTerms(e.target.checked)}
                  className="mt-1 accent-[#191970]"
                />
                <span>
                  Je confirme ma demande de commande auprès de MIDEESSI TECH S.A.R.L. Le tarif définitif selon mes fonctionnalités me sera confirmé par écrit avant tout paiement. *
                </span>
              </label>

              <div className="flex flex-nowrap items-center gap-2 sm:gap-3 pt-1">
                <button
                  type="submit"
                  disabled={submitting}
                  className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-7 !py-3 text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting ? 'Envoi…' : 'Valider ma commande'}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('installment')}
                  className="m-btn-secondary flex-1 sm:flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  Offre ACCÈS (3x)
                </button>
              </div>
            </section>
          </form>
        )}

        {/* ════════════════════════════════════════════════════════════════
            PARCOURS 2 — ÉTAPE 1 : CONTRAT COMPLET OFFRE ACCÈS (7 ARTICLES)
        ════════════════════════════════════════════════════════════════ */}
        {!isCashMode && step === 'contract' && (
          <div className="space-y-10">
            <header className="space-y-3">
              <span className="m-label mb-0">Étape 1 sur 4 · Offre MIDEESSI ACCÈS</span>
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(26px, 4.4vw, 40px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
              >
                Contrat de prestation &amp; paiement échelonné
              </h1>
              <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
                Choisissez votre formule puis parcourez les 7 articles ci-dessous. Pour un paiement comptant sans contrat d’échelonnement ni pièce d’identité, sélectionnez « Payer comptant ».
              </p>
            </header>

            {selectorBar}

            <article className="space-y-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#E5E7EB]">
                <div className="text-xs text-[#6B7280]">
                  <strong className="text-[#111111]">MIDEESSI TECH S.A.R.L.</strong> · Cotonou, Bénin · RCCM RB/COT/26 B 43411 · IFU 3202688549855 · {ACCES_CONTRACT_VERSION}
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4B5563] hover:text-[#191970]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimer
                </button>
              </div>

              <div className="space-y-8">
                {contractArticles.map((art) => (
                  <section key={art.number} className="space-y-2.5">
                    <h2 className="text-base sm:text-lg font-semibold text-[#111111]">
                      <span className="text-[#191970]">{art.number}</span> — {art.title}
                    </h2>
                    {art.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-sm text-[#4B5563] leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
              </div>
            </article>

            <div className="pt-8 border-t border-[#E5E7EB] space-y-5">
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                En cliquant ci-dessous, vous confirmez avoir lu et accepté l’ensemble des 7 articles du contrat MIDEESSI ACCÈS ({ACCES_CONTRACT_VERSION}) avant d’accéder au formulaire de dossier.
              </p>
              <div className="flex flex-nowrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleAcceptContract}
                  className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-7 !py-3 text-xs sm:text-sm"
                >
                  <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  J’accepte les conditions
                </button>
                <a
                  href={buildWhatsAppAccesUrl(`Bonjour MIDEESSI, j'ai une question sur le contrat MIDEESSI ACCÈS (${pack.name}).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            PARCOURS 2 — ÉTAPE 2 : CONNEXION RAPIDE (OFFRE ACCÈS UNIQUEMENT)
        ════════════════════════════════════════════════════════════════ */}
        {!isCashMode && step === 'auth' && (
          <div className="max-w-md space-y-7">
            <header className="space-y-2.5">
              <span className="m-label mb-0">Étape 2 sur 4 · Connexion sécurisée</span>
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(24px, 3.8vw, 34px)', lineHeight: 1.12, letterSpacing: '-0.025em' }}
              >
                Connectez-vous pour sécuriser votre dossier
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Votre espace personnel isole votre pièce d’identité (conformité APDP) et conserve votre dossier sans rien perdre.
              </p>
            </header>

            {authError && (
              <div className="py-3 px-4 border-l-2 border-red-600 bg-red-50/60 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleAuth}
              className="m-btn-secondary w-full text-sm disabled:opacity-60"
            >
              Continuer avec Google (1 clic)
            </button>

            <div className="flex items-center gap-3 text-xs text-[#6B7280]">
              <div className="h-px flex-1 bg-[#E5E7EB]" />
              <span>ou par email</span>
              <div className="h-px flex-1 bg-[#E5E7EB]" />
            </div>

            <div className="flex items-center gap-6 border-b border-[#E5E7EB] text-sm">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('signup');
                  setAuthError('');
                }}
                className="pb-2 font-medium border-b-2 -mb-px transition-colors"
                style={{
                  color: authTab === 'signup' ? '#191970' : '#6B7280',
                  borderColor: authTab === 'signup' ? '#191970' : 'transparent',
                }}
              >
                Créer mon compte
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setAuthError('');
                }}
                className="pb-2 font-medium border-b-2 -mb-px transition-colors"
                style={{
                  color: authTab === 'login' ? '#191970' : '#6B7280',
                  borderColor: authTab === 'login' ? '#191970' : 'transparent',
                }}
              >
                J’ai déjà un compte
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {authTab === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#111111] mb-1.5">Nom et prénoms</label>
                    <input
                      type="text"
                      required
                      value={authFullName}
                      onChange={(e) => setAuthFullName(e.target.value)}
                      placeholder="Ex. Kossi Mensah"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111111] mb-1.5">Téléphone WhatsApp</label>
                    <input
                      type="tel"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      placeholder="+229 01 XX XX XX XX"
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1.5">Adresse email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="vous@entreprise.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1.5">Mot de passe</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Au moins 6 caractères"
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={authBusy}
                className="m-btn-primary w-full text-sm disabled:opacity-60"
              >
                {authBusy
                  ? 'Connexion en cours…'
                  : authTab === 'signup'
                  ? 'Créer mon compte et continuer'
                  : 'Me connecter et continuer'}
              </button>
            </form>

            <div className="flex items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setStep('contract')}
                className="text-[#6B7280] hover:text-[#191970] underline"
              >
                Relire le contrat
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('cash')}
                className="text-[#6B7280] hover:text-[#191970] underline"
              >
                Passer en paiement comptant (sans compte)
              </button>
            </div>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════════════
            PARCOURS 2 — ÉTAPE 3 : DOSSIER, PIÈCE APDP & SIGNATURE
        ════════════════════════════════════════════════════════════════ */}
        {!isCashMode && step === 'dossier' && (
          <form onSubmit={handleAccesSubmit} className="space-y-10">
            <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E5E7EB]">
              <div className="space-y-2">
                <span className="m-label mb-0">Étape 3 sur 4 · Dossier contractuel ACCÈS</span>
                <h1
                  className="font-bold text-[#111111]"
                  style={{ fontSize: 'clamp(24px, 3.8vw, 34px)', lineHeight: 1.12, letterSpacing: '-0.025em' }}
                >
                  Vos informations, pièce justificative &amp; signature
                </h1>
                <p className="text-xs sm:text-sm text-[#4B5563]">
                  {user?.email} · {pack.name} · {estimate.pricePrefix.toLowerCase()}{formatFcfa(estimate.upfront)} au démarrage
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep('contract')}
                className="text-xs text-[#6B7280] hover:text-[#191970] underline self-start sm:self-auto"
              >
                Relire le contrat
              </button>
            </header>

            {formError && (
              <div className="py-3 px-4 border-l-2 border-red-600 bg-red-50/60 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <section className="space-y-4">
              <h2 className="text-sm font-semibold text-[#191970]">1. Identité contractuelle</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Nom et prénoms complets (tels que sur votre pièce) *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex. Kossi Arnaud MENSAH"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Entreprise ou marque (optionnel)
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex. Maison Sika SARL"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Numéro WhatsApp actif *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsappPhone}
                    onChange={(e) => setWhatsappPhone(e.target.value)}
                    placeholder="+229 01 9X XX XX XX"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Ville et quartier
                  </label>
                  <input
                    type="text"
                    value={cityNeighborhood}
                    onChange={(e) => setCityNeighborhood(e.target.value)}
                    placeholder="Ex. Cotonou, Haie Vive"
                    className={inputClass}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-8 border-t border-[#E5E7EB]">
              <h2 className="text-sm font-semibold text-[#191970]">2. Votre projet ({pack.name})</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#111111] mb-1.5">
                      {packSlug === 'sur-mesure'
                        ? 'Type de site spécifique *'
                        : 'Type de site spécifique (optionnel)'}
                    </label>
                    <input
                      type="text"
                      required={packSlug === 'sur-mesure'}
                      value={customSiteType}
                      onChange={(e) => setCustomSiteType(e.target.value)}
                      placeholder="Ex. Assurance, immobilier, réservation, école…"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#111111] mb-1.5">
                      Nom de domaine souhaité (optionnel)
                    </label>
                    <input
                      type="text"
                      value={desiredDomain}
                      onChange={(e) => setDesiredDomain(e.target.value)}
                      placeholder={`Ex. ${pack.exampleDomain}`}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Décrivez votre activité et les fonctionnalités attendues *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={projectBrief}
                    onChange={(e) => setProjectBrief(e.target.value)}
                    placeholder="Décrivez votre besoin, les pages ou modules souhaités afin que nous confirmions votre tarif final par écrit."
                    className={`${inputClass} resize-none`}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4 pt-8 border-t border-[#E5E7EB]">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[#191970]">
                  3. Pièce d’identité (filigrane APDP automatique)
                </h2>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Votre navigateur applique automatiquement le filigrane « USAGE EXCLUSIF CONTRAT MIDEESSI TECH SARL » avant envoi dans notre espace privé chiffré. Suppression définitive au plus tard 6 mois après règlement final.
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  checked={idDocDeferred}
                  onChange={(e) => setIdDocDeferred(e.target.checked)}
                  className="mt-0.5 accent-[#191970]"
                />
                <span>
                  Je n’ai pas ma pièce sur moi aujourd’hui : enregistrer mon dossier maintenant et déposer ma pièce plus tard (le démarrage attendra réception de la pièce et du 1er versement).
                </span>
              </label>

              {!idDocDeferred && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#111111] mb-1.5">Type de pièce *</label>
                      <select
                        value={idDocType}
                        onChange={(e) => setIdDocType(e.target.value as DocType)}
                        className={inputClass}
                      >
                        <option value="CIP">CIP (Certificat d’Identification Personnelle)</option>
                        <option value="CNI">Carte Nationale d’Identité (CNI)</option>
                        <option value="Passeport">Passeport</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#111111] mb-1.5">Numéro de la pièce / NPI *</label>
                      <input
                        type="text"
                        required={!idDocDeferred}
                        value={idDocNumber}
                        onChange={(e) => setIdDocNumber(e.target.value)}
                        placeholder="Ex. 1023456789"
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#111111]">Photo Recto de la pièce *</div>
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D1D5DB] hover:border-[#191970] text-xs font-medium text-[#111111] cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-[#191970]" />
                        {uploadingSide === 'front' ? 'Filigrane & envoi…' : frontPath ? 'Remplacer le recto' : 'Choisir ou photographier'}
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => handleKycFile('front', e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {frontMeta && <div className="text-xs text-[#4B5563]">{frontMeta}</div>}
                      {frontPreview && (
                        <img
                          src={frontPreview}
                          alt="Aperçu recto filigrané"
                          className="w-full h-36 object-cover rounded-lg border border-[#E5E7EB]"
                        />
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-[#111111]">Photo Verso (optionnel)</div>
                      <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#D1D5DB] hover:border-[#191970] text-xs font-medium text-[#111111] cursor-pointer transition-colors">
                        <Upload className="w-3.5 h-3.5 text-[#191970]" />
                        {uploadingSide === 'back' ? 'Filigrane & envoi…' : backPath ? 'Remplacer le verso' : 'Ajouter le verso'}
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          className="hidden"
                          onChange={(e) => handleKycFile('back', e.target.files?.[0] ?? null)}
                        />
                      </label>
                      {backMeta && <div className="text-xs text-[#4B5563]">{backMeta}</div>}
                      {backPreview && (
                        <img
                          src={backPreview}
                          alt="Aperçu verso filigrané"
                          className="w-full h-36 object-cover rounded-lg border border-[#E5E7EB]"
                        />
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="space-y-5 pt-8 border-t border-[#E5E7EB]">
              <h2 className="text-sm font-semibold text-[#191970]">4. Engagement final &amp; signature</h2>

              <div className="space-y-3 text-xs sm:text-sm text-[#4B5563]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedOwnership}
                    onChange={(e) => setAcceptedOwnership(e.target.checked)}
                    className="mt-1 accent-[#191970]"
                  />
                  <span>
                    Je certifie l’exactitude des informations transmises, je prends note que le tarif final peut être ajusté selon les fonctionnalités demandées et confirmé par écrit avant le 1er versement, et j’accepte la réserve de propriété technique ainsi que l’Article 5. *
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptedApdp}
                    onChange={(e) => setAcceptedApdp(e.target.checked)}
                    className="mt-1 accent-[#191970]"
                  />
                  <span>
                    J’autorise MIDEESSI TECH S.A.R.L. à traiter mes données et ma pièce d’identité exclusivement pour l’exécution du contrat MIDEESSI ACCÈS (suppression au plus tard 6 mois après règlement final — Loi APDP Bénin). *
                  </span>
                </label>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#111111]">Votre signature (au doigt ou à la souris)</span>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="inline-flex items-center gap-1 text-[#6B7280] hover:text-[#111111]"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Effacer
                  </button>
                </div>
                <canvas
                  ref={canvasRef}
                  width={680}
                  height={150}
                  onPointerDown={handleSigDown}
                  onPointerMove={handleSigMove}
                  onPointerUp={handleSigUp}
                  onPointerCancel={handleSigUp}
                  style={{ touchAction: 'none' }}
                  className="w-full h-36 rounded-lg bg-white border border-[#D1D5DB] cursor-crosshair"
                />
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Mention « Lu et approuvé » — confirmez votre nom complet *
                  </label>
                  <input
                    type="text"
                    required
                    value={signatureTyped}
                    onChange={(e) => setSignatureTyped(e.target.value)}
                    placeholder="Tapez votre nom complet"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#6B7280] max-w-md">
                  Aucun paiement n’est débité automatiquement. Le montant définitif et le lien de 1er versement sont confirmés par écrit à l’étape suivante.
                </p>
                <button
                  type="submit"
                  disabled={submitting || uploadingSide !== null}
                  className="m-btn-primary text-sm disabled:opacity-50 shrink-0"
                >
                  {submitting ? 'Signature et enregistrement…' : 'Valider et signer mon dossier'}
                </button>
              </div>
            </section>
          </form>
        )}

        {/* ════════════════════════════════════════════════════════════════
            CONFIRMATION COMMUNE (COMPTANT MC-... OU ACCÈS MA-...)
        ════════════════════════════════════════════════════════════════ */}
        {step === 'confirmed' && submittedDossier && (
          <div className="space-y-10">
            <header className="space-y-3">
              <span className="m-label mb-0">
                {submittedDossier.payment_mode === 'cash'
                  ? `Commande comptant · Réf. ${submittedDossier.reference}`
                  : `Contrat ACCÈS signé · Réf. ${submittedDossier.reference}`}
              </span>
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(26px, 4vw, 38px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
              >
                {submittedDossier.payment_mode === 'cash'
                  ? 'Votre commande est bien enregistrée'
                  : 'Votre dossier MIDEESSI ACCÈS est enregistré'}
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                {submittedDossier.payment_mode === 'cash'
                  ? 'Aucune pièce d’identité n’est demandée. Notre équipe vous confirme par écrit le montant définitif selon vos fonctionnalités et lance votre projet en priorité dès réception de l’acompte.'
                  : submittedDossier.status === 'attente_piece'
                  ? 'Votre engagement est enregistré en attente de pièce d’identité. Déposez votre pièce puis validez le tarif final et le 1er versement sur WhatsApp pour démarrer.'
                  : submittedDossier.is_custom_quote
                  ? 'Votre dossier est enregistré. Notre équipe vous confirme par écrit le montant définitif selon vos fonctionnalités avant tout premier versement.'
                  : 'Votre contrat et votre pièce filigranée sont enregistrés. Il ne reste que le 1er versement pour lancer immédiatement la conception.'}
              </p>
            </header>

            <div className="border-y border-[#E5E7EB] divide-y divide-[#E5E7EB] text-sm">
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Référence</span>
                <strong className="text-[#111111] font-mono">{submittedDossier.reference}</strong>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Formule</span>
                <strong className="text-[#111111] text-right">
                  {submittedDossier.payment_mode === 'cash'
                    ? 'Paiement comptant (50 % démarrage + 50 % livraison)'
                    : 'Offre MIDEESSI ACCÈS (3 tranches)'}
                </strong>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Solution</span>
                <strong className="text-[#111111] text-right">{submittedDossier.pack_name}</strong>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Client</span>
                <span className="text-[#111111] text-right">
                  {submittedDossier.full_name}
                  {submittedDossier.company_name ? ` (${submittedDossier.company_name})` : ''}
                </span>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Contacts</span>
                <span className="text-[#111111] text-right">
                  {submittedDossier.whatsapp_phone} · {submittedDossier.email}
                </span>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">
                  {submittedDossier.payment_mode === 'cash'
                    ? 'Acompte indicatif (50 %)'
                    : '1er versement indicatif'}
                </span>
                <strong className="text-[#191970] text-right">
                  {formatFcfa(submittedDossier.upfront_amount)}
                </strong>
              </div>
              <div className="py-3.5 flex justify-between gap-4">
                <span className="text-[#6B7280]">Horodatage (SHA-256)</span>
                <span className="font-mono text-xs text-[#4B5563] text-right break-all">
                  {submittedDossier.contract_hash_sha256.slice(0, 32)}… ·{' '}
                  {new Date(submittedDossier.contract_accepted_at).toLocaleString('fr-FR')}
                </span>
              </div>
            </div>

            {submittedDossier.signature_data_url && (
              <div className="space-y-2">
                <div className="text-xs text-[#6B7280]">
                  Signature (« Lu et approuvé — {submittedDossier.signature_typed_name} »)
                </div>
                <img
                  src={submittedDossier.signature_data_url}
                  alt="Signature client"
                  className="h-16 object-contain border-b border-[#E5E7EB] pb-2"
                />
              </div>
            )}

            <div className="space-y-4">
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Ouvrez la discussion officielle sur <strong className="text-[#111111]">{ACCES_WHATSAPP_DISPLAY}</strong> avec votre référence pré-remplie pour confirmer votre périmètre et recevoir les modalités de règlement ainsi que votre Reçu Officiel #1.
              </p>

              <div className="flex flex-nowrap items-center gap-2 sm:gap-3">
                <a
                  href={confirmWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-7 !py-3 text-xs sm:text-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  Finaliser sur WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  <Printer className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  Imprimer
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Historique minimal si connecté */}
        {user && myDossiers.length > 0 && step !== 'confirmed' && (
          <div className="pt-8 border-t border-[#E5E7EB] space-y-3">
            <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
              Vos dossiers existants
            </div>
            <div className="divide-y divide-[#E5E7EB] text-xs">
              {myDossiers.map((d) => (
                <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-[#111111]">{d.reference}</span>
                    <span className="text-[#6B7280]"> · {d.pack_name}</span>
                  </div>
                  <span className="text-[#191970] font-medium">
                    {d.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
