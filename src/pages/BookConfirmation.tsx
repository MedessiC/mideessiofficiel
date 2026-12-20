import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, Download, ExternalLink, RefreshCw, XCircle } from 'lucide-react';
import SEO from '../components/SEO';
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

const BookConfirmation = () => {
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>('loading');
  const [record, setRecord] = useState<StatusResponse | null>(null);
  const [attempts, setAttempts] = useState(0);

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

  return (
    <>
      <SEO title="Confirmation d’achat — MIDEESSI Learn" description="Statut de ton achat de guide PDF MIDEESSI." />

      <div className="min-h-screen bg-white text-[#0F172A] pt-[104px] pb-24 px-5">
        <div className="mx-auto w-full max-w-[460px] rounded-3xl border border-[#E2E8F0] p-8 text-center shadow-[0_12px_36px_rgba(15,23,42,0.05)]">
          {status === 'loading' && (
            <>
              <Clock size={40} className="mx-auto text-[#191970]" />
              <h1 className="mt-4 text-2xl font-bold text-[#0F172A]">Vérification…</h1>
              <p className="mt-2 text-sm text-[#475569]">On confirme ton paiement auprès du serveur.</p>
            </>
          )}

          {status === 'paid' && (
            <>
              <CheckCircle2 size={44} className="mx-auto text-emerald-600" />
              <h1 className="mt-4 text-2xl font-extrabold text-[#191970]">
                {Number(record?.amount) === 0 ? 'Accès confirmé' : 'Achat confirmé'}
              </h1>
              <p className="mt-2 text-sm text-[#475569]">
                Merci{record?.fullName ? ` ${record.fullName}` : ''}. Ton guide{' '}
                <strong>{record?.bookTitle || 'MIDEESSI Learn'}</strong> est prêt.
              </p>
              <div className="mt-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 text-sm">
                <span className="text-[#64748B]">Référence :</span>{' '}
                <strong className="text-[#0F172A]">{record?.reference || reference}</strong>
              </div>
              <div className="mt-6 flex flex-col gap-3">
                {record?.downloadUrl ? (
                  <a
                    href={record.downloadUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3 text-sm font-semibold text-white hover:bg-[#141560] transition-colors"
                  >
                    <Download size={16} />
                    Télécharger le PDF
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => void fetchStatus(reference)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3 text-sm font-semibold text-white hover:bg-[#141560]"
                  >
                    <RefreshCw size={15} />
                    Générer le lien PDF
                  </button>
                )}

                {record?.viewUrl && (
                  <a
                    href={record.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#CBD5E1] px-6 py-2.5 text-sm font-semibold text-[#191970] hover:bg-[#F8FAFC]"
                  >
                    <ExternalLink size={14} />
                    Ouvrir dans le navigateur
                  </a>
                )}

                {record?.bonusBook?.downloadUrl && (
                  <div className="mt-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-left">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                      Bonus inclus offert (0 FCFA)
                    </p>
                    <p className="mt-0.5 text-sm font-bold text-[#191970]">
                      {record.bonusBook.title}
                    </p>
                    <a
                      href={record.bonusBook.downloadUrl}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] transition-colors"
                    >
                      <Download size={14} />
                      Télécharger le Tome 1 offert (PDF)
                    </a>
                  </div>
                )}

                <p className="mt-1 text-xs text-[#64748B]">
                  Lien valable 1 heure. Conserve ta référence pour régénérer le téléchargement plus tard.
                </p>

                <Link
                  to={resolvedSlug ? getRoute.libraryDetail(resolvedSlug) : ROUTES.LIBRARY}
                  className="text-sm font-medium text-[#64748B] hover:text-[#191970]"
                >
                  Retour au guide
                </Link>
              </div>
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
