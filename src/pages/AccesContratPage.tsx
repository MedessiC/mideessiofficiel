import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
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
  createMetaEventId,
  getMetaBrowserIds,
  trackAccesInitiateCheckout,
  trackAccesLead,
  trackAccesWhatsAppContact,
} from '../utils/metaPixel';
import {
  ACCES_CONTRACT_VERSION,
  ACCES_SELECTOR_ORDER,
  ACCES_PACKS,
  ACCES_WHATSAPP_DISPLAY,
  type AccesPackSlug,
  type AccesPaymentMode,
  buildCanonicalContractText,
  buildGeneralAccesContractArticles,
  buildWhatsAppAccesUrl,
  formatFcfa,
  resolveAccesPack,
} from '../data/accesOffer';

type PageView = 'choose' | 'cash-form' | 'contract-sheet' | 'auth' | 'dossier' | 'confirmed';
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

const DRAFT_KEY = 'mideessi_acces_contract_draft_v4';
const CONTRACT_PDF_URL = '/Contrat_MIDEESSI_ACCES.pdf';

interface LocalDraft {
  packSlug: AccesPackSlug;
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
  const urlStep = searchParams.get('step');
  const urlPack = searchParams.get('pack');

  const [view, setView] = useState<PageView>(() => {
    if (urlStep === 'dossier') return user ? 'dossier' : 'auth';
    if (urlStep === 'contrat') return 'contract-sheet';
    if (urlStep === 'comptant') return 'cash-form';
    return 'choose';
  });

  const [packSlug, setPackSlug] = useState<AccesPackSlug>(() =>
    urlPack ? resolveAccesPack(urlPack).slug : initialDraft.packSlug ?? 'vitrine',
  );
  const [customSiteType, setCustomSiteType] = useState<string>(initialDraft.customSiteType ?? '');
  const [contractAccepted, setContractAccepted] = useState<boolean>(
    () => Boolean(urlStep === 'dossier' || initialDraft.contractAccepted),
  );

  // Auth inline state (Parcours échelonné)
  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Formulaire projet (Comptant & Échelonné)
  const [fullName, setFullName] = useState(initialDraft.fullName ?? '');
  const [companyName, setCompanyName] = useState(initialDraft.companyName ?? '');
  const [whatsappPhone, setWhatsappPhone] = useState(initialDraft.whatsappPhone ?? '');
  const [contactEmail, setContactEmail] = useState(initialDraft.contactEmail ?? '');
  const [cityNeighborhood, setCityNeighborhood] = useState(initialDraft.cityNeighborhood ?? '');
  const [desiredDomain, setDesiredDomain] = useState(initialDraft.desiredDomain ?? '');
  const [projectBrief, setProjectBrief] = useState(initialDraft.projectBrief ?? '');
  const [acceptedCashTerms, setAcceptedCashTerms] = useState<boolean>(Boolean(initialDraft.acceptedCashTerms));
  const [websiteTrap, setWebsiteTrap] = useState('');

  // Champs spécifiques Échelonné ACCÈS (Pièce APDP + double case + signature)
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
  const trackedCheckoutModesRef = useRef<Set<string>>(new Set());

  // Soumission & Résultat
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [submittedDossier, setSubmittedDossier] = useState<SavedDossier | null>(null);
  const [myDossiers, setMyDossiers] = useState<SavedDossier[]>([]);

  const pack = ACCES_PACKS[packSlug];
  const cashUpfront50 = Math.round(pack.totalPrice * 0.5);
  const generalArticles = useMemo(() => buildGeneralAccesContractArticles(), []);

  useEffect(() => {
    if (profile?.full_name && !fullName) setFullName(profile.full_name);
    if (profile?.phone && !whatsappPhone) setWhatsappPhone(profile.phone);
    if (user?.email && !contactEmail) setContactEmail(user.email);
    if (profile?.full_name && !signatureTyped) setSignatureTyped(profile.full_name);
  }, [profile, user?.email]);

  useEffect(() => {
    if (user && contractAccepted && view === 'auth') {
      setView('dossier');
    }
  }, [user, contractAccepted, view]);

  useEffect(() => {
    const mode: 'choose' | 'cash' | 'installment' | null =
      view === 'choose'
        ? 'choose'
        : view === 'cash-form'
          ? 'cash'
          : view === 'contract-sheet' || view === 'auth' || view === 'dossier'
            ? 'installment'
            : null;
    if (!mode || trackedCheckoutModesRef.current.has(mode)) return;
    trackedCheckoutModesRef.current.add(mode);
    trackAccesInitiateCheckout({
      paymentMode: mode,
      packSlug: pack.slug,
      packName: pack.name,
      value: pack.totalPrice,
    });
  }, [view, pack.slug, pack.name, pack.totalPrice]);

  useEffect(() => {
    if (view === 'confirmed') return;
    saveDraft({
      packSlug,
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
    view,
    packSlug,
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

  const navigateView = (next: PageView, stepParam?: string) => {
    setFormError('');
    setAuthError('');
    setView(next);
    const params = new URLSearchParams();
    if (stepParam) params.set('step', stepParam);
    setSearchParams(params, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAcceptContractSheet = () => {
    setContractAccepted(true);
    navigateView(user ? 'dossier' : 'auth', 'dossier');
  };

  const handleGoogleAuth = async () => {
    setAuthError('');
    setAuthBusy(true);
    persistRedirectTarget('/acces/contrat?step=dossier');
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

      const metaLabel = `Filigrane APDP appliqué · ${processed.sizeKb} Ko`;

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
      setFormError('Précisez le type de site spécifique souhaité.');
      return;
    }
    if (projectBrief.trim().length < 10) {
      setFormError('Décrivez brièvement votre projet et vos besoins (10 caractères min.).');
      return;
    }
    if (!acceptedCashTerms) {
      setFormError('Veuillez cocher l’acceptation des conditions de commande.');
      return;
    }

    setSubmitting(true);
    try {
      const leadEventId = createMetaEventId('LEAD');
      const metaTracking = getMetaBrowserIds();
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
          leadEventId,
          metaTracking,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dossier) {
        throw new Error(data.error || 'Impossible d’enregistrer votre commande pour le moment.');
      }

      const saved = data.dossier as SavedDossier;
      trackAccesLead({
        reference: saved.reference,
        paymentMode: 'cash',
        packSlug: saved.pack_slug,
        packName: saved.pack_name,
        value: saved.total_price,
        eventID: leadEventId,
      });

      clearDraft();
      setSubmittedDossier(saved);
      navigateView('confirmed');
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors de l’envoi de votre commande.');
    } finally {
      setSubmitting(false);
    }
  };

  // Soumission complète Échelonné ACCÈS (compte + contrat + pièce APDP + signature)
  const handleAccesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user || !session?.access_token) {
      setView('auth');
      return;
    }
    if (fullName.trim().length < 3) {
      setFormError('Indiquez votre nom et prénoms complets tels que sur votre pièce d’identité.');
      return;
    }
    if (whatsappPhone.replace(/\D/g, '').length < 8) {
      setFormError('Indiquez un numéro WhatsApp actif valide.');
      return;
    }
    if (packSlug === 'sur-mesure' && customSiteType.trim().length < 3) {
      setFormError('Précisez le type de site spécifique souhaité.');
      return;
    }
    if (projectBrief.trim().length < 10) {
      setFormError('Décrivez brièvement votre projet et les fonctionnalités attendues (10 caractères min.).');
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
      const leadEventId = createMetaEventId('LEAD');
      const metaTracking = getMetaBrowserIds();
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
          leadEventId,
          metaTracking,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.dossier) {
        throw new Error(data.error || 'Impossible d’enregistrer votre dossier pour le moment.');
      }

      const saved = data.dossier as SavedDossier;
      trackAccesLead({
        reference: saved.reference,
        paymentMode: 'installment',
        packSlug: saved.pack_slug,
        packName: saved.pack_name,
        value: saved.total_price,
        eventID: leadEventId,
      });

      clearDraft();
      setSubmittedDossier(saved);
      navigateView('confirmed');
    } catch (err: any) {
      setFormError(err?.message || 'Erreur lors de la validation du dossier.');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmWhatsAppUrl = submittedDossier
    ? buildWhatsAppAccesUrl(
        submittedDossier.payment_mode === 'cash'
          ? `Bonjour MIDEESSI, je viens de passer une commande Comptant (Réf. ${submittedDossier.reference}) pour ${submittedDossier.pack_name}. Pouvez-vous me confirmer le devis final et les modalités de démarrage ?`
          : `Bonjour MIDEESSI, je viens de signer mon contrat MIDEESSI ACCÈS (Réf. ${submittedDossier.reference}) pour ${submittedDossier.pack_name}. Pouvez-vous finaliser le démarrage avec moi ?`,
      )
    : buildWhatsAppAccesUrl('Bonjour MIDEESSI, j’ai une question pour commander mon site web.');

  const inputClass =
    'w-full px-3.5 py-2.5 bg-white border border-[#E5E7EB] rounded-lg text-sm text-[#111111] placeholder-[#9CA3AF] focus:border-[#191970] outline-none transition-colors';

  /* ════════════════════════════════════════════════════════════════
     VUE 1 : CHOIX DE LA FORMULE (GROS TITRE + DESCRIPTION + 2 CARTES ILLUSTRÉES)
  ════════════════════════════════════════════════════════════════ */
  if (view === 'choose') {
    return (
      <div
        style={{ backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}
        className="min-h-screen pt-28 pb-24"
      >
        <SEO
          title="Contrat & Commande — Paiement comptant ou échelonné | MIDEESSI"
          description="Choisissez votre formule pour lancer votre site web : paiement comptant direct ou paiement échelonné en 3 tranches encadré par contrat MIDEESSI ACCÈS."
        />

        <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12">
          <header className="text-center max-w-2xl mx-auto space-y-4">
            <h1
              className="font-bold text-[#111111]"
              style={{
                fontSize: 'clamp(32px, 5.5vw, 54px)',
                lineHeight: 1.06,
                letterSpacing: '-0.035em',
              }}
            >
              Contrat &amp; Commande
            </h1>
            <p className="text-sm sm:text-base text-[#4B5563] leading-relaxed">
              Choisissez la formule qui vous convient : réglez comptant pour démarrer directement, ou choisissez l’échelonnement encadré par contrat MIDEESSI ACCÈS.
            </p>
          </header>

          {/* 2 grandes cartes illustrées côte à côte */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Carte 1 : Paiement comptant */}
            <button
              type="button"
              onClick={() => navigateView('cash-form', 'comptant')}
              className="group text-left bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden transition-all duration-300 hover:border-[#191970]/45 hover:-translate-y-1 flex flex-col"
              style={{ boxShadow: '0 10px 30px rgba(15,23,42,0.05)' }}
            >
              <div className="w-full aspect-[16/10] bg-[#F5F7FB] overflow-hidden">
                <img
                  src="/acces-comptant.webp"
                  alt="Illustration paiement comptant"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
                    Paiement comptant
                  </h2>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    50 % au démarrage, 50 % à la livraison. Aucune pièce d’identité demandée et accès complets dès mise en ligne.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#191970]">
                  <span>Commander comptant</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </button>

            {/* Carte 2 : Paiement échelonné (Offre ACCÈS) */}
            <button
              type="button"
              onClick={() => navigateView('contract-sheet', 'contrat')}
              className="group text-left bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden transition-all duration-300 hover:border-[#191970]/45 hover:-translate-y-1 flex flex-col"
              style={{ boxShadow: '0 10px 30px rgba(15,23,42,0.05)' }}
            >
              <div className="w-full aspect-[16/10] bg-[#F5F7FB] overflow-hidden">
                <img
                  src="/acces-echelonne.webp"
                  alt="Illustration paiement échelonné Offre ACCÈS"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
                    Paiement échelonné
                  </h2>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    Bénéficiez de l’Offre ACCÈS dès 50 000 FCFA en 3 tranches, encadrée par contrat officiel MIDEESSI TECH S.A.R.L.
                  </p>
                </div>
                <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#191970]">
                  <span>Consulter le contrat</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </button>
          </div>

          <div className="text-center pt-2">
            <a
              href={buildWhatsAppAccesUrl(`Bonjour MIDEESSI, j'aimerais être conseillé pour lancer mon site web (${pack.name}).`)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAccesWhatsAppContact({
                  source: 'acces_contrat_choose',
                  packSlug: pack.slug,
                  packName: pack.name,
                  value: pack.totalPrice,
                })
              }
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4B5563] hover:text-[#191970] underline underline-offset-4 transition-colors"
            >
              Préférez-vous démarrer directement sur WhatsApp ? ({ACCES_WHATSAPP_DISPLAY})
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════════
     VUE 2A : FEUILLE BLANCHE 3D DU CONTRAT (SI PAIEMENT ÉCHELONNÉ)
  ════════════════════════════════════════════════════════════════ */
  if (view === 'contract-sheet') {
    return (
      <div className="min-h-screen bg-[#ECEFF5] text-[#111111] pt-24 pb-24 print:bg-white print:pt-0 print:pb-0">
        <SEO
          title="Contrat officiel MIDEESSI ACCÈS — Paiement échelonné"
          description="Lisez et téléchargez le contrat officiel MIDEESSI ACCÈS en PDF avant de valider votre dossier."
        />

        <style>{`
          .paper-3d-stage {
            perspective: 1800px;
          }
          .paper-3d-sheet {
            position: relative;
            background: #FFFFFF;
            box-shadow:
              0 34px 70px -22px rgba(15, 23, 42, 0.24),
              0 12px 24px -10px rgba(15, 23, 42, 0.12),
              0 0 0 1px rgba(15, 23, 42, 0.06);
            transform: rotateX(0.4deg);
            transform-origin: top center;
          }
          .paper-3d-fold {
            position: absolute;
            top: 0;
            right: 0;
            width: 34px;
            height: 34px;
            background: linear-gradient(225deg, #ECEFF5 48%, #E2E8F0 50%, #F8FAFC 56%, #FFFFFF 100%);
            box-shadow: -3px 3px 8px rgba(15, 23, 42, 0.08);
            pointer-events: none;
          }
          @media print {
            .paper-3d-sheet { box-shadow: none !important; transform: none !important; }
            .paper-3d-fold, .paper-3d-under { display: none !important; }
          }
        `}</style>

        <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-8">
          {/* Barre supérieure sobre */}
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <button
              type="button"
              onClick={() => navigateView('choose')}
              className="m-btn-ghost text-xs sm:text-sm font-medium text-[#4B5563] hover:text-[#191970]"
            >
              <ArrowLeft className="w-4 h-4" />
              Changer de formule
            </button>

            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <a
                href={CONTRACT_PDF_URL}
                download="Contrat_MIDEESSI_ACCES.pdf"
                className="inline-flex items-center gap-1.5 font-semibold text-[#191970] hover:underline"
              >
                <Download className="w-4 h-4" />
                Télécharger (PDF)
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 font-medium text-[#4B5563] hover:text-[#111111]"
              >
                <Printer className="w-4 h-4" />
                Imprimer
              </button>
            </div>
          </div>

          {/* La feuille blanche A4 en 3D avec feuilles empilées en dessous */}
          <div className="paper-3d-stage relative">
            <div
              aria-hidden="true"
              className="paper-3d-under hidden sm:block absolute inset-0 rounded-[4px] bg-[#F8FAFC] border border-black/5"
              style={{
                transform: 'translateY(12px) rotate(-0.85deg) scale(0.992)',
                boxShadow: '0 22px 45px -18px rgba(15,23,42,0.16)',
              }}
            />
            <div
              aria-hidden="true"
              className="paper-3d-under hidden sm:block absolute inset-0 rounded-[4px] bg-[#FCFDFF] border border-black/5"
              style={{
                transform: 'translateY(6px) rotate(0.55deg) scale(0.996)',
                boxShadow: '0 16px 34px -16px rgba(15,23,42,0.12)',
              }}
            />

            <article className="paper-3d-sheet rounded-[4px] px-6 py-9 sm:px-14 sm:py-14 space-y-8">
              <div className="paper-3d-fold" aria-hidden="true" />

              {/* En-tête officiel papier à en-tête MIDEESSI */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b-2 border-[#191970]">
                <img
                  src="/mideessi-light.png"
                  alt="MIDEESSI TECH S.A.R.L."
                  className="h-9 sm:h-10 w-auto object-contain self-start"
                />
                <div className="text-xs text-[#4B5563] sm:text-right leading-relaxed">
                  <div className="font-bold text-[#111111]">MIDEESSI TECH S.A.R.L.</div>
                  <div>Îlot 1953, Parcelle O, Zogbo · Cotonou, Bénin</div>
                  <div>RCCM RB/COT/26 B 43411 · IFU 3202688549855</div>
                  <div>contact@mideessi.com · {ACCES_WHATSAPP_DISPLAY}</div>
                </div>
              </div>

              {/* Titre du contrat sur la feuille */}
              <div className="space-y-1.5">
                <h1
                  className="font-bold text-[#111111]"
                  style={{ fontSize: 'clamp(20px, 3vw, 28px)', lineHeight: 1.2, letterSpacing: '-0.02em' }}
                >
                  CONTRAT DE PRESTATION WEB &amp; D’ENGAGEMENT DE PAIEMENT ÉCHELONNÉ
                </h1>
                <p className="text-xs text-[#6B7280]">
                  Offre MIDEESSI ACCÈS · Version officielle {ACCES_CONTRACT_VERSION}
                </p>
              </div>

              {/* 7 Articles sur la feuille blanche */}
              <div className="space-y-6">
                {generalArticles.map((art) => (
                  <section key={art.number} className="space-y-2">
                    <h2 className="text-sm sm:text-base font-bold text-[#111111]">
                      <span className="text-[#191970]">{art.number}</span> — {art.title}
                    </h2>
                    {art.paragraphs.map((p, idx) => (
                      <p key={idx} className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </section>
                ))}
              </div>

              {/* Pied de feuille officiel */}
              <div className="pt-8 mt-8 border-t border-[#E5E7EB] grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#4B5563]">
                <div>
                  <div className="font-semibold text-[#111111]">Pour MIDEESSI TECH S.A.R.L.</div>
                  <div>Vivotin Medessi COOVI · Gérant</div>
                  <div className="text-[#6B7280]">Cotonou, République du Bénin</div>
                </div>
                <div>
                  <div className="font-semibold text-[#111111]">Le Client</div>
                  <div>Signature électronique &amp; mention « Lu et approuvé »</div>
                  <div className="text-[#6B7280]">Validées à l’étape suivante (horodatage SHA-256)</div>
                </div>
              </div>
            </article>
          </div>

          {/* Actions sous la feuille 3D — 1 seule ligne même sur mobile */}
          <div className="pt-2 flex flex-nowrap items-center justify-center gap-2 sm:gap-4 print:hidden">
            <button
              type="button"
              onClick={handleAcceptContractSheet}
              className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-8 !py-3.5 text-xs sm:text-sm"
            >
              <Check className="w-4 h-4 shrink-0" />
              J’accepte les conditions
            </button>
            <a
              href={CONTRACT_PDF_URL}
              download="Contrat_MIDEESSI_ACCES.pdf"
              className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3.5 text-xs sm:text-sm bg-white"
            >
              <Download className="w-4 h-4 shrink-0" />
              Télécharger PDF
            </a>
          </div>
        </div>
      </div>
    );
  }

  /* ════════════════════════════════════════════════════════════════
     AUTRES VUES : COMPTANT EXPRESS, CONNEXION, DOSSIER APDP, CONFIRMATION
  ════════════════════════════════════════════════════════════════ */
  return (
    <div
      style={{ backgroundColor: 'var(--color-bg-white)', color: 'var(--color-text-primary)' }}
      className="min-h-screen pt-24 pb-24"
    >
      <SEO
        title="Validation de votre commande — MIDEESSI"
        description="Finalisez votre commande comptant ou votre dossier MIDEESSI ACCÈS."
      />

      <div className="max-w-3xl mx-auto px-5 sm:px-8 space-y-8">
        {/* Retour contextuel */}
        {view !== 'confirmed' && (
          <button
            type="button"
            onClick={() =>
              view === 'cash-form'
                ? navigateView('choose')
                : navigateView('contract-sheet', 'contrat')
            }
            className="m-btn-ghost text-xs font-medium text-[#4B5563] hover:text-[#191970]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {view === 'cash-form' ? 'Changer de formule' : 'Relire le contrat'}
          </button>
        )}

        {/* ── VUE 2B : FORMULAIRE RAPIDE PAIEMENT COMPTANT ── */}
        {view === 'cash-form' && (
          <form onSubmit={handleCashSubmit} data-clarity-mask="true" className="space-y-8">
            <header className="space-y-2.5">
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(26px, 4.2vw, 38px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
              >
                Commande paiement comptant
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                50 % au démarrage, 50 % à la livraison. Aucune pièce d’identité demandée, accès complets remis dès mise en ligne.
              </p>
            </header>

            {formError && (
              <div className="py-3 px-4 border-l-2 border-red-600 bg-red-50/60 text-xs sm:text-sm text-red-700 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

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
              <h2 className="text-sm font-semibold text-[#191970]">2. Votre projet</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Type de site souhaité *
                  </label>
                  <select
                    value={packSlug}
                    onChange={(e) => setPackSlug(e.target.value as AccesPackSlug)}
                    className={inputClass}
                  >
                    {ACCES_SELECTOR_ORDER.map((slug) => (
                      <option key={slug} value={slug}>
                        {ACCES_PACKS[slug].name}
                      </option>
                    ))}
                  </select>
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

              {packSlug === 'sur-mesure' && (
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Précisez le type de site spécifique *
                  </label>
                  <input
                    type="text"
                    required
                    value={customSiteType}
                    onChange={(e) => setCustomSiteType(e.target.value)}
                    placeholder="Ex. Assurance / Sinistres, immobilier, réservation, école…"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1.5">
                  Décrivez votre activité et les fonctionnalités souhaitées *
                </label>
                <textarea
                  required
                  rows={4}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  placeholder="Décrivez votre besoin afin que nous confirmions votre devis exact par écrit."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </section>

            <section className="space-y-5 pt-8 border-t border-[#E5E7EB]">
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Base indicative : à partir de <strong className="text-[#111111]">{formatFcfa(pack.totalPrice)}</strong> (acompte 50 % dès {formatFcfa(cashUpfront50)} + 50 % à la livraison). Le tarif définitif selon vos fonctionnalités est confirmé par écrit avant tout paiement.
              </p>

              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#4B5563] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={acceptedCashTerms}
                  onChange={(e) => setAcceptedCashTerms(e.target.checked)}
                  className="mt-1 accent-[#191970]"
                />
                <span>
                  Je confirme ma demande auprès de MIDEESSI TECH S.A.R.L. (tarif final confirmé par écrit avant paiement, 2 séries de retouches incluses, propriété complète dès livraison). *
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
                <a
                  href={buildWhatsAppAccesUrl(`Bonjour MIDEESSI, je souhaite commander un ${pack.name} en paiement comptant.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackAccesWhatsAppContact({
                      source: 'acces_contrat_cash_form',
                      paymentMode: 'cash',
                      packSlug: pack.slug,
                      packName: pack.name,
                      value: pack.totalPrice,
                    })
                  }
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  WhatsApp
                </a>
              </div>
            </section>
          </form>
        )}

        {/* ── VUE 3 : CONNEXION (APRÈS ACCEPTATION DU CONTRAT ÉCHELONNÉ) ── */}
        {view === 'auth' && (
          <div data-clarity-mask="true" className="max-w-md space-y-7">
            <header className="space-y-2.5">
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(24px, 3.8vw, 34px)', lineHeight: 1.12, letterSpacing: '-0.025em' }}
              >
                Connectez-vous pour sécuriser votre dossier
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Votre espace personnel protège votre pièce d’identité (conformité APDP) et enregistre votre contrat signé.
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
          </div>
        )}

        {/* ── VUE 4 : DOSSIER, PIÈCE FILIGRANÉE APDP & SIGNATURE (ÉCHELONNÉ) ── */}
        {view === 'dossier' && (
          <form onSubmit={handleAccesSubmit} data-clarity-mask="true" className="space-y-10">
            <header className="space-y-2 pb-6 border-b border-[#E5E7EB]">
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(24px, 3.8vw, 34px)', lineHeight: 1.12, letterSpacing: '-0.025em' }}
              >
                Votre dossier &amp; signature
              </h1>
              <p className="text-xs sm:text-sm text-[#4B5563]">
                Connecté en tant que {user?.email} · Paiement échelonné MIDEESSI ACCÈS
              </p>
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
              <h2 className="text-sm font-semibold text-[#191970]">2. Votre projet</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Type de site souhaité *
                  </label>
                  <select
                    value={packSlug}
                    onChange={(e) => setPackSlug(e.target.value as AccesPackSlug)}
                    className={inputClass}
                  >
                    {ACCES_SELECTOR_ORDER.map((slug) => (
                      <option key={slug} value={slug}>
                        {ACCES_PACKS[slug].name}
                      </option>
                    ))}
                  </select>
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

              {packSlug === 'sur-mesure' && (
                <div>
                  <label className="block text-xs font-medium text-[#111111] mb-1.5">
                    Précisez le type de site spécifique *
                  </label>
                  <input
                    type="text"
                    required
                    value={customSiteType}
                    onChange={(e) => setCustomSiteType(e.target.value)}
                    placeholder="Ex. Assurance / Sinistres, immobilier, réservation, école…"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111111] mb-1.5">
                  Décrivez votre activité et les fonctionnalités attendues *
                </label>
                <textarea
                  required
                  rows={4}
                  value={projectBrief}
                  onChange={(e) => setProjectBrief(e.target.value)}
                  placeholder="Décrivez votre besoin afin que nous confirmions votre tarif définitif par écrit avant tout premier versement."
                  className={`${inputClass} resize-none`}
                />
              </div>
            </section>

            <section className="space-y-4 pt-8 border-t border-[#E5E7EB]">
              <div className="space-y-1">
                <h2 className="text-sm font-semibold text-[#191970]">
                  3. Pièce d’identité (filigrane APDP automatique)
                </h2>
                <p className="text-xs text-[#4B5563] leading-relaxed">
                  Importez uniquement une photo nette (JPG, PNG ou WebP) : notre système applique automatiquement le filigrane « USAGE EXCLUSIF MIDEESSI ACCÈS — MIDEESSI TECH SARL » avant envoi dans notre coffre privé. Suppression définitive sous 6 mois après règlement final.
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
                  Je n’ai pas ma pièce sur moi aujourd’hui : enregistrer mon dossier et déposer ma pièce plus tard.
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
                          accept="image/jpeg,image/png,image/webp"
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
                          accept="image/jpeg,image/png,image/webp"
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
                    Je certifie l’exactitude des informations transmises, je prends note que le tarif définitif est confirmé par écrit selon mes fonctionnalités avant le 1er versement, et j’accepte la réserve de propriété technique ainsi que l’Article 5. *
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
                    J’autorise MIDEESSI TECH S.A.R.L. à traiter mes données et ma pièce d’identité exclusivement pour l’exécution du contrat MIDEESSI ACCÈS (suppression sous 6 mois après règlement final — Loi APDP Bénin). *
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

              <div className="pt-2 flex flex-nowrap items-center gap-2 sm:gap-3">
                <button
                  type="submit"
                  disabled={submitting || uploadingSide !== null}
                  className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-8 !py-3 text-xs sm:text-sm disabled:opacity-50"
                >
                  {submitting ? 'Signature…' : 'Valider et signer'}
                </button>
                <a
                  href={CONTRACT_PDF_URL}
                  download="Contrat_MIDEESSI_ACCES.pdf"
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  PDF
                </a>
              </div>
            </section>
          </form>
        )}

        {/* ── VUE 5 : CONFIRMATION OFFICIELLE ── */}
        {view === 'confirmed' && submittedDossier && (
          <div data-clarity-mask="true" className="space-y-9">
            <header className="space-y-3">
              <span className="m-label mb-0">
                {submittedDossier.payment_mode === 'cash'
                  ? `Commande comptant · Réf. ${submittedDossier.reference}`
                  : `Contrat signé · Réf. ${submittedDossier.reference}`}
              </span>
              <h1
                className="font-bold text-[#111111]"
                style={{ fontSize: 'clamp(26px, 4vw, 38px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
              >
                {submittedDossier.payment_mode === 'cash'
                  ? 'Votre commande est enregistrée'
                  : 'Votre dossier MIDEESSI ACCÈS est enregistré'}
              </h1>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                Notre équipe vous confirme par écrit votre montant définitif selon vos fonctionnalités puis lance la création dès réception du premier règlement.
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
                    ? 'Paiement comptant (50 % / 50 %)'
                    : 'Paiement échelonné (Offre ACCÈS)'}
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
                <span className="text-[#6B7280]">Horodatage (SHA-256)</span>
                <span className="font-mono text-xs text-[#4B5563] text-right break-all">
                  {submittedDossier.contract_hash_sha256.slice(0, 28)}…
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

            <div className="flex flex-nowrap items-center gap-2 sm:gap-3">
              <a
                href={confirmWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackAccesWhatsAppContact({
                    source: 'acces_contrat_confirmed',
                    paymentMode: submittedDossier.payment_mode,
                    packSlug: submittedDossier.pack_slug,
                    packName: submittedDossier.pack_name,
                    value: submittedDossier.total_price,
                  })
                }
                className="m-btn-primary flex-1 sm:flex-none !px-4 sm:!px-7 !py-3 text-xs sm:text-sm"
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                Finaliser sur WhatsApp
              </a>
              {submittedDossier.payment_mode === 'installment' ? (
                <a
                  href={CONTRACT_PDF_URL}
                  download="Contrat_MIDEESSI_ACCES.pdf"
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  PDF
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="m-btn-secondary flex-none !px-3.5 sm:!px-6 !py-3 text-xs sm:text-sm"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  Imprimer
                </button>
              )}
            </div>

            <div>
              <Link to="/acces" className="text-xs text-[#6B7280] hover:text-[#191970] underline">
                Retour à la page ACCÈS
              </Link>
            </div>
          </div>
        )}

        {/* Historique minimal si connecté */}
        {user && myDossiers.length > 0 && view !== 'confirmed' && (
          <div data-clarity-mask="true" className="pt-8 border-t border-[#E5E7EB] space-y-3">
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
