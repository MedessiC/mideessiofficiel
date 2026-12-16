import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import SEO from '../components/SEO';
import { ROUTES } from '../utils/routes';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const WHATSAPP_NUMBER = '2290164409691';

type PaymentStatus = 'loading' | 'pending_payment' | 'paid' | 'failed' | 'unknown';

interface StatusResponse {
  reference: string;
  status: 'pending_payment' | 'paid' | 'failed';
  cohorte?: 'mobile' | 'ordi';
  fullName?: string;
  amount?: number;
}

const MicodeConfirmation = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<PaymentStatus>('loading');
  const [record, setRecord] = useState<StatusResponse | null>(null);
  const [attempts, setAttempts] = useState(0);

  const reference =
    searchParams.get('ref') ||
    searchParams.get('reference') ||
    (() => {
      try {
        return sessionStorage.getItem('micode_last_ref') || '';
      } catch {
        return '';
      }
    })();

  const fetchStatus = async (ref: string) => {
    if (!ref || !/^MIC-[A-Z0-9]{8}$/i.test(ref)) {
      setStatus('unknown');
      return;
    }

    try {
      const cleanRef = ref.toUpperCase();
      const statusUrl = API_BASE
        ? `${API_BASE}/api/micode/status/${encodeURIComponent(cleanRef)}`
        : SUPABASE_URL
          ? `${SUPABASE_URL}/functions/v1/micode-status?ref=${encodeURIComponent(cleanRef)}`
          : `/api/micode/status/${encodeURIComponent(cleanRef)}`;
      const headers: Record<string, string> = {};
      if (!API_BASE && SUPABASE_ANON_KEY) {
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

  const cohorteLabel = record?.cohorte === 'ordi' ? 'MICODE Ordi' : 'MICODE Mobile';
  const whatsappConfirmUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `Bonjour MIDEESSI, voici ma référence d'inscription ${cohorteLabel} : ${reference || 'N/A'}`
  )}`;

  return (
    <>
      <SEO title="Confirmation MICODE — MIDEESSI" description="Statut de ton inscription MICODE." />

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
              <h1 className="mt-4 text-2xl font-extrabold text-[#191970]">Inscription confirmée</h1>
              <p className="mt-2 text-sm text-[#475569]">
                Merci{record?.fullName ? ` ${record.fullName}` : ''}. Ta place en{' '}
                <strong>{cohorteLabel}</strong> est réservée.
              </p>
              <div className="mt-5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 text-sm">
                <span className="text-[#64748B]">Référence :</span>{' '}
                <strong className="text-[#0F172A]">{record?.reference || reference}</strong>
              </div>
              <p className="mt-4 text-xs text-[#64748B]">
                Un email de confirmation a été envoyé à l’adresse indiquée.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <a
                  href={whatsappConfirmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full bg-[#191970] px-6 py-3 text-sm font-semibold text-white hover:bg-[#141560] transition-colors"
                >
                  Rejoindre le WhatsApp MICODE
                </a>
                <Link
                  to={ROUTES.APPRENDRE}
                  className="text-sm font-medium text-[#64748B] hover:text-[#191970]"
                >
                  Retour à MICODE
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
                Aucun montant n’a été débité définitivement. Tu peux réessayer ou nous écrire sur WhatsApp.
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <Link
                  to={ROUTES.MICODE_INSCRIPTION}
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

export default MicodeConfirmation;
