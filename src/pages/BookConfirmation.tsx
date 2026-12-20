import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Clock, Download, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import SEO from '../components/SEO';
import { BookConfirmationWebinaireStage } from '../components/BookConfirmationWebinaireStage';
import { getRoute, ROUTES } from '../utils/routes';
import { trackMetaPurchaseOnce } from '../utils/metaPixel';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const WHATSAPP_NUMBER = '2290164409691';

type PaymentStatus = 'loading' | 'pending_payment' | 'paid' | 'failed' | 'unknown';

interface StatusResponse {
  reference: string;
  status: 'pending_payment' | 'paid' | 'failed';
  bookSlug?: string;
  bookTitle?: string;
  fullName?: string;
  amount?: number;
  failureReason?: string | null;
  downloadUrl?: string | null;
  viewUrl?: string | null;
  bonusBook?: {
    slug: string;
    title: string;
    downloadUrl?: string | null;
    viewUrl?: string | null;
  } | null;
}

function getFailureGuidance(reason?: string | null): string {
  const norm = (reason || '').toUpperCase();
  if (norm.includes('LOW_BALANCE') || norm.includes('INSUFFICIENT') || norm.includes('LIMIT_REACHED')) {
    return 'Solde Mobile Money insuffisant ou plafond atteint. Recharge ton compte ou réessaie avec un autre numéro.';
  }
  if (norm.includes('TIMEOUT') || norm.includes('EXPIRED')) {
    return 'La validation USSD a expiré avant confirmation. Relance le paiement et valide directement sur ton téléphone.';
  }
  if (norm.includes('CANCEL') || norm.includes('REJECT')) {
    return 'La demande de paiement a été annulée sur le téléphone. Aucun montant n’a été débité.';
  }
  return 'Aucun montant n’a été débité définitivement. Tu peux réessayer ou nous écrire sur WhatsApp.';
}

const COUNTDOWN_SECONDS = 5;

const BookConfirmation = () => {
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>('loading');
  const [record, setRecord] = useState<StatusResponse | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [stage, setStage] = useState<'confirm' | 'webinaire'>('confirm');
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [countdownPaused, setCountdownPaused] = useState(false);

  const reference =
    searchParams.get('ref') ||
    searchParams.get('reference') ||
    (() => {
      try {
        return (
          (routeSlug ? sessionStorage.getItem(`book_last_ref_${routeSlug}`) : null) ||
          sessionStorage.getItem('book_last_ref') ||
          ''
        );
      } catch {
        return '';
      }
    })();

  const fetchStatus = async (ref: string) => {
    if (!ref || !/^LIB-[A-Z0-9]{8}$/i.test(ref)) {
      setStatus('unknown');
      return;
    }

    try {
      const cleanRef = ref.toUpperCase();
      const statusUrl = SUPABASE_URL
        ? `${SUPABASE_URL}/functions/v1/book-status?ref=${encodeURIComponent(cleanRef)}`
        : `/api/books/status?ref=${encodeURIComponent(cleanRef)}`;
      const headers: Record<string, string> = {};
      if (SUPABASE_ANON_KEY) {
        headers.apikey = SUPABASE_ANON_KEY;
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
      }
      const response = await fetch(statusUrl, { headers });
      if (!response.ok) {
        setStatus('unknown');
        return;
      }
      const data = (await response.json()) as StatusResponse;
      setRecord(data);
      setStatus(data.status || 'pending_payment');
    } catch {
      setStatus('unknown');
    }
  };

  useEffect(() => {
    void fetchStatus(reference);
  }, [reference]);

  useEffect(() => {
    if (status !== 'pending_payment' || attempts >= 24 || !reference) return;
    const timer = window.setTimeout(() => {
      setAttempts((prev) => prev + 1);
      void fetchStatus(reference);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [status, attempts, reference]);

  const resolvedSlug = record?.bookSlug || routeSlug || '';

  useEffect(() => {
    if (status !== 'paid' || !record) return;
    const paidRef = record.reference || reference;
    if (!paidRef) return;
    const amt = Number(record.amount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    trackMetaPurchaseOnce({
      reference: paidRef,
      contentId: resolvedSlug || 'guide-mideessi',
      contentName: record.bookTitle || 'Guide MIDEESSI Learn',
      value: amt,
      currency: 'XOF',
    });
  }, [status, record, reference, resolvedSlug]);
  const whatsappConfirmUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Bonjour MIDEESSI, voici ma référence d'achat (${record?.bookTitle || resolvedSlug || 'guide PDF'}) : ${reference || 'N/A'}`,
  )}`;

  useEffect(() => {
    if (status !== 'paid' || stage !== 'confirm' || countdownPaused) return;
    if (secondsLeft <= 0) {
      setStage('webinaire');
      return;
    }
    const timer = window.setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [status, stage, countdownPaused, secondsLeft]);

  const handleBackToPdfs = () => {
    setCountdownPaused(true);
    setStage('confirm');
  };

  if (status === 'paid') {
    const progressPct = Math.max(0, Math.min(100, (secondsLeft / COUNTDOWN_SECONDS) * 100));

    return (
      <>
        <SEO title="Confirmation d’achat — MIDEESSI Learn" description="Statut de ton achat de guide PDF MIDEESSI." />

        <div className="min-h-[calc(100vh-64px)] bg-white text-[#0F172A] relative overflow-x-hidden">
          <style>{`
            @keyframes mideessiRingPulse {
              0% { transform: scale(0.75); opacity: 0.72; }
              100% { transform: scale(1.68); opacity: 0; }
            }
            @keyframes mideessiPopSpring {
              0% { transform: scale(0.45); opacity: 0; }
              65% { transform: scale(1.08); opacity: 1; }
              100% { transform: scale(1); opacity: 1; }
            }
            @keyframes mideessiCheckDraw {
              from { stroke-dashoffset: 38; }
              to { stroke-dashoffset: 0; }
            }
            @keyframes mideessiDotFloat {
              0%, 100% { transform: translateY(0px) scale(1); }
              50% { transform: translateY(-4px) scale(1.15); }
            }
            .mideessi-ring-pulse { animation: mideessiRingPulse 2s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
            .mideessi-pop-spring { animation: mideessiPopSpring 650ms cubic-bezier(0.22, 1, 0.36, 1) forwards; }
            .mideessi-check-draw {
              stroke-dasharray: 38;
              stroke-dashoffset: 38;
              animation: mideessiCheckDraw 480ms 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
            }
            .mideessi-dot-float { animation: mideessiDotFloat 2.4s ease-in-out infinite; }
            .book-stage-panel {
              transition:
                opacity 680ms cubic-bezier(0.22, 1, 0.36, 1),
                transform 680ms cubic-bezier(0.22, 1, 0.36, 1),
                filter 680ms cubic-bezier(0.22, 1, 0.36, 1);
            }
            @media (prefers-reduced-motion: reduce) {
              .mideessi-ring-pulse,
              .mideessi-pop-spring,
              .mideessi-check-draw,
              .mideessi-dot-float {
                animation: none !important;
                stroke-dashoffset: 0 !important;
              }
              .book-stage-panel {
                transition: opacity 150ms ease !important;
                transform: none !important;
                filter: none !important;
              }
            }
          `}</style>

          {/* ÉCRAN 1 : Confirmation ouverte SANS CADRE + animation MIDEESSI + chrono 5s en haut */}
          <div
            aria-hidden={stage !== 'confirm'}
            className={`book-stage-panel ${
              stage === 'confirm'
                ? 'relative opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto min-h-[calc(100vh-64px)] flex flex-col'
                : 'fixed inset-x-0 top-[64px] opacity-0 -translate-y-2.5 scale-[0.985] blur-[8px] pointer-events-none min-h-[calc(100vh-64px)] flex flex-col'
            }`}
          >
            {/* Barre de progression 5s tout en haut */}
            <div className="h-[3px] w-full bg-[#E2E8F0] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#191970] to-[#FFD700] transition-all duration-1000 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Barre discrète de décompte (sans répéter le logo de la navbar) */}
            <div className="mx-auto w-full max-w-[680px] px-5 pt-4 flex items-center justify-between">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[#64748B]">
                MIDEESSI Learn
              </span>
              <div className="flex items-center gap-3 text-xs sm:text-sm font-bold text-[#191970]">
                {!countdownPaused ? (
                  <>
                    <span>Suite dans {secondsLeft}s</span>
                    <button
                      type="button"
                      onClick={() => setCountdownPaused(true)}
                      className="text-[#64748B] hover:text-[#191970] font-semibold cursor-pointer"
                    >
                      Pause
                    </button>
                  </>
                ) : (
                  <span>En pause</span>
                )}
                <button
                  type="button"
                  onClick={() => setStage('webinaire')}
                  className="underline hover:opacity-75 cursor-pointer"
                >
                  Passer
                </button>
              </div>
            </div>

            {/* Contenu centré sans aucun cadre derrière */}
            <div className="flex-1 flex flex-col items-center justify-center px-5 pb-16 pt-6 text-center">
              {/* Animation réelle MIDEESSI (#191970 + #FFD700) */}
              <div className="relative flex h-24 w-24 items-center justify-center mb-5">
                <div className="mideessi-ring-pulse absolute inset-0 rounded-full border-2 border-[#FFD700]" />
                <div
                  className="mideessi-ring-pulse absolute inset-0 rounded-full border border-[#191970]/30"
                  style={{ animationDelay: '0.65s' }}
                />
                <span className="mideessi-dot-float absolute top-1 right-2 h-2.5 w-2.5 rounded-full bg-[#FFD700]" />
                <span
                  className="mideessi-dot-float absolute bottom-2 left-1 h-2 w-2 rounded-full bg-[#191970]/40"
                  style={{ animationDelay: '0.8s' }}
                />
                <div className="mideessi-pop-spring relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-[#191970] shadow-[0_14px_30px_rgba(25,25,112,0.28)]">
                  <svg
                    width="30"
                    height="30"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#FFD700"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline className="mideessi-check-draw" points="20 6 9 17 4 12" />
                  </svg>
                </div>
              </div>

              <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-[#191970]">
                {Number(record?.amount) === 0 ? 'Accès confirmé' : 'Achat confirmé'}
              </h1>

              <p className="mt-2.5 max-w-[420px] text-sm sm:text-[15px] leading-relaxed text-[#475569]">
                Merci{record?.fullName ? ` ${record.fullName}` : ''}. Ton guide{' '}
                <strong className="text-[#0F172A]">{record?.bookTitle || 'MIDEESSI Learn'}</strong>
                {record?.bonusBook?.downloadUrl ? ' + Tome 1 offert' : ''} est prêt et envoyé par e-mail.
              </p>

              <p className="mt-2.5 text-xs font-semibold text-[#64748B]">
                Référence : <span className="text-[#0F172A]">{record?.reference || reference}</span>
              </p>

              <div className="mt-7 w-full max-w-[340px] flex flex-col gap-3">
                {record?.downloadUrl ? (
                  <a
                    href={record.downloadUrl}
                    onClick={() => setCountdownPaused(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3.5 text-sm font-extrabold text-[#FFD700] shadow-[0_12px_26px_rgba(25,25,112,0.22)] hover:bg-[#141560] transition-colors"
                  >
                    <Download size={16} />
                    Télécharger le PDF
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCountdownPaused(true);
                      void fetchStatus(reference);
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3.5 text-sm font-extrabold text-[#FFD700] shadow-[0_12px_26px_rgba(25,25,112,0.22)] hover:bg-[#141560] cursor-pointer"
                  >
                    <RefreshCw size={15} />
                    Générer le lien PDF
                  </button>
                )}

                {record?.bonusBook?.downloadUrl && (
                  <a
                    href={record.bonusBook.downloadUrl}
                    onClick={() => setCountdownPaused(true)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#191970] bg-white px-6 py-3 text-sm font-extrabold text-[#191970] hover:bg-[#F8FAFC] transition-colors"
                  >
                    <Download size={15} />
                    Télécharger Tome 1 offert (PDF)
                  </a>
                )}

                {record?.viewUrl && (
                  <a
                    href={record.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setCountdownPaused(true)}
                    className="inline-flex items-center justify-center gap-1.5 pt-1 text-xs font-semibold text-[#191970] hover:underline"
                  >
                    <ExternalLink size={13} />
                    Ouvrir dans le navigateur
                  </a>
                )}

                <p className="mt-1 text-[11px] text-[#64748B]">
                  Lien valable 1 heure. Conserve ta référence pour régénérer le téléchargement plus tard.
                </p>

                <Link
                  to={resolvedSlug ? getRoute.libraryDetail(resolvedSlug) : ROUTES.LIBRARY}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#191970]"
                >
                  Retour au guide
                </Link>
              </div>
            </div>
          </div>

          {/* ÉCRAN 2 : Apparition directe Webinaire 1 + CTA S'inscrire + Main 3D Accueil */}
          <div
            aria-hidden={stage !== 'webinaire'}
            className={`book-stage-panel ${
              stage === 'webinaire'
                ? 'relative opacity-100 translate-y-0 scale-100 blur-0 pointer-events-auto'
                : 'fixed inset-x-0 top-[64px] opacity-0 translate-y-4 scale-[0.99] blur-[6px] pointer-events-none'
            }`}
          >
            <BookConfirmationWebinaireStage
              visible={stage === 'webinaire'}
              onBackToPdfs={handleBackToPdfs}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SEO title="Confirmation d’achat — MIDEESSI Learn" description="Statut de ton achat de guide PDF MIDEESSI." />

      <div className="min-h-[calc(100vh-64px)] bg-white text-[#0F172A] pt-10 pb-24 px-5">
        <div className="mx-auto w-full max-w-[460px] rounded-3xl border border-[#E2E8F0] p-8 text-center shadow-[0_12px_36px_rgba(15,23,42,0.05)]">
          {status === 'loading' && (
            <>
              <Clock size={40} className="mx-auto text-[#191970]" />
              <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">Vérification…</h1>
              <p className="mt-2 text-sm text-[#475569]">On confirme ton paiement auprès du serveur.</p>
            </>
          )}

          {status === 'pending_payment' && (
            <>
              <Clock size={44} className="mx-auto text-[#191970]" />
              <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">Paiement en attente</h1>
              <p className="mt-2 text-sm text-[#475569]">
                Valide la transaction sur ton téléphone. Cette page se met à jour automatiquement.
              </p>
              {reference && (
                <p className="mt-3 text-xs text-[#64748B]">
                  Référence : <strong>{reference}</strong>
                </p>
              )}
              <button
                type="button"
                onClick={() => void fetchStatus(reference)}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-full border border-[#CBD5E1] px-5 py-2.5 text-sm font-semibold text-[#191970] hover:bg-[#F8FAFC]"
              >
                <RefreshCw size={15} />
                Vérifier à nouveau
              </button>
            </>
          )}

          {(status === 'failed' || status === 'unknown') && (
            <>
              <XCircle size={44} className="mx-auto text-red-500" />
              <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">
                {status === 'failed' ? 'Paiement non abouti' : 'Référence introuvable'}
              </h1>
              <p className="mt-2 text-sm text-[#475569]">
                {status === 'failed'
                  ? getFailureGuidance(record?.failureReason)
                  : 'Aucun montant n’a été débité définitivement. Tu peux réessayer ou nous écrire sur WhatsApp.'}
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to={resolvedSlug ? getRoute.libraryAchat(resolvedSlug) : ROUTES.LIBRARY}
                  className="inline-flex items-center justify-center rounded-full bg-[#191970] px-6 py-3 text-sm font-semibold text-white hover:bg-[#141560]"
                >
                  Réessayer
                </Link>
                <a
                  href={whatsappConfirmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-[#191970] underline"
                >
                  Contacter sur WhatsApp
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default BookConfirmation;
