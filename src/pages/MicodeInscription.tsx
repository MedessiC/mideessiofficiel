import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { isValidPhoneNumber, type CountryCode } from 'libphonenumber-js';
import SEO from '../components/SEO';
import AppleImage from '../components/AppleImage';
import InternationalPhoneInput, { type PhoneChangePayload } from '../components/InternationalPhoneInput';
import { ROUTES } from '../utils/routes';

type Cohorte = 'mobile' | 'ordi';
type PaymentCountry = 'BJ' | 'TG' | 'CI' | 'SN' | 'BF' | 'CG';
type FeexPayNetwork =
  | 'mtn'
  | 'moov'
  | 'celtiis_bj'
  | 'togocom_tg'
  | 'moov_tg'
  | 'mtn_ci'
  | 'moov_ci'
  | 'orange_ci'
  | 'free_sn'
  | 'orange_sn'
  | 'moov_bf'
  | 'mtn_cg';

interface OperatorOption {
  id: FeexPayNetwork;
  label: string;
  logo?: string;
  logoClass?: string;
}

const PAYMENT_COUNTRIES: CountryCode[] = ['BJ', 'TG', 'CI', 'SN', 'BF', 'CG'];
const PAYMENT_COUNTRY_SET = new Set<string>(PAYMENT_COUNTRIES);

const MTN_LOGO = '/micode-operators/mtn-momo.webp';
const MOOV_LOGO = '/micode-operators/moov-money.webp';
const CELTIIS_LOGO = '/micode-operators/celtiis.svg';

const OPERATORS_BY_COUNTRY: Record<PaymentCountry, OperatorOption[]> = {
  BJ: [
    { id: 'mtn', label: 'MTN MoMo', logo: MTN_LOGO, logoClass: 'h-9 w-9 rounded-lg object-contain' },
    { id: 'moov', label: 'Moov Money', logo: MOOV_LOGO, logoClass: 'h-10 w-auto max-w-full object-contain' },
    { id: 'celtiis_bj', label: 'Celtiis Cash', logo: CELTIIS_LOGO, logoClass: 'h-9 w-auto max-w-full object-contain' },
  ],
  TG: [
    { id: 'togocom_tg', label: 'Mixx / T-Money' },
    { id: 'moov_tg', label: 'Flooz Moov', logo: MOOV_LOGO, logoClass: 'h-10 w-auto max-w-full object-contain' },
  ],
  CI: [
    { id: 'mtn_ci', label: 'MTN MoMo', logo: MTN_LOGO, logoClass: 'h-9 w-9 rounded-lg object-contain' },
    { id: 'moov_ci', label: 'Moov Money', logo: MOOV_LOGO, logoClass: 'h-10 w-auto max-w-full object-contain' },
    { id: 'orange_ci', label: 'Orange Money' },
  ],
  SN: [
    { id: 'free_sn', label: 'Free Money' },
    { id: 'orange_sn', label: 'Orange Money' },
  ],
  BF: [{ id: 'moov_bf', label: 'Moov Money', logo: MOOV_LOGO, logoClass: 'h-10 w-auto max-w-full object-contain' }],
  CG: [{ id: 'mtn_cg', label: 'MTN MoMo', logo: MTN_LOGO, logoClass: 'h-9 w-9 rounded-lg object-contain' }],
};

const BJ_MTN_PREFIXES = new Set([
  '42', '46', '50', '51', '52', '53', '54', '56', '57', '59',
  '61', '62', '66', '67', '69', '90', '91', '96', '97',
]);
const BJ_MOOV_PREFIXES = new Set([
  '45', '55', '58', '60', '63', '64', '65', '68', '94', '95', '98', '99',
]);
const BJ_CELTIIS_PREFIXES = new Set([
  '20', '21', '22', '23', '24', '25', '26', '27', '28', '29',
  '40', '41', '43', '44', '47', '48', '49',
]);
const TG_MOOV_PREFIXES = new Set(['96', '97', '98', '99', '79']);

function detectNetwork(country: PaymentCountry, e164: string): FeexPayNetwork | null {
  const digits = e164.replace(/\D/g, '');
  if (country === 'BJ') {
    const local = digits.startsWith('229') ? digits.slice(3) : digits;
    const prefix = local.startsWith('01') ? local.slice(2, 4) : local.slice(0, 2);
    if (local.length >= 4) {
      if (BJ_MTN_PREFIXES.has(prefix)) return 'mtn';
      if (BJ_MOOV_PREFIXES.has(prefix)) return 'moov';
      if (BJ_CELTIIS_PREFIXES.has(prefix)) return 'celtiis_bj';
    }
    return null;
  }
  if (country === 'TG') {
    const local = digits.startsWith('228') ? digits.slice(3) : digits;
    if (local.length >= 2) {
      return TG_MOOV_PREFIXES.has(local.slice(0, 2)) ? 'moov_tg' : 'togocom_tg';
    }
    return null;
  }
  if (country === 'CI') {
    const local = digits.startsWith('225') ? digits.slice(3) : digits;
    if (local.startsWith('05')) return 'mtn_ci';
    if (local.startsWith('01')) return 'moov_ci';
    if (local.startsWith('07')) return 'orange_ci';
    return null;
  }
  if (country === 'SN') {
    const local = digits.startsWith('221') ? digits.slice(3) : digits;
    if (local.startsWith('76')) return 'free_sn';
    if (local.startsWith('77') || local.startsWith('78')) return 'orange_sn';
    return null;
  }
  if (country === 'BF') return 'moov_bf';
  if (country === 'CG') return 'mtn_cg';
  return null;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const REGISTER_ENDPOINT = API_BASE
  ? `${API_BASE}/api/micode/register`
  : SUPABASE_URL
    ? `${SUPABASE_URL}/functions/v1/micode-register`
    : '/api/micode/register';
const REGISTRATION_FEE = 5000;
const WHATSAPP_NUMBER = '2290164409691';

const MicodeInscription = () => {
  const navigate = useNavigate();
  const [cohorte, setCohorte] = useState<Cohorte>('mobile');
  const [fullName, setFullName] = useState('');

  // WhatsApp (indépendant, tous pays)
  const [waCountry, setWaCountry] = useState<CountryCode>('BJ');
  const [waNational, setWaNational] = useState('');
  const [waE164, setWaE164] = useState('');

  // Paiement Mobile Money (pays actifs FeexPay)
  const [payCountry, setPayCountry] = useState<PaymentCountry>('BJ');
  const [payNational, setPayNational] = useState('');
  const [payE164, setPayE164] = useState('');
  const [network, setNetwork] = useState<FeexPayNetwork>('mtn');
  const [networkLockedByUser, setNetworkLockedByUser] = useState(false);

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWhatsappFallback, setShowWhatsappFallback] = useState(false);

  const availableOperators = useMemo(
    () => OPERATORS_BY_COUNTRY[payCountry] || OPERATORS_BY_COUNTRY.BJ,
    [payCountry],
  );

  const canCopyFromWhatsapp = Boolean(waE164 && PAYMENT_COUNTRY_SET.has(waCountry));

  const handleWhatsappChange = (payload: PhoneChangePayload) => {
    setWaCountry(payload.country);
    setWaNational(payload.national);
    setWaE164(payload.e164);
  };

  const handlePaymentPhoneChange = (payload: PhoneChangePayload) => {
    const nextCountry = PAYMENT_COUNTRY_SET.has(payload.country)
      ? (payload.country as PaymentCountry)
      : payCountry;

    const countryChanged = nextCountry !== payCountry;
    setPayCountry(nextCountry);
    setPayNational(payload.national);
    setPayE164(payload.e164);

    if (countryChanged) {
      setNetworkLockedByUser(false);
      const detected = detectNetwork(nextCountry, payload.e164);
      setNetwork(detected || OPERATORS_BY_COUNTRY[nextCountry][0].id);
      return;
    }

    if (!networkLockedByUser) {
      const detected = detectNetwork(nextCountry, payload.e164);
      if (detected) setNetwork(detected);
    }
  };

  const handleCopyWhatsappToPayment = () => {
    if (!canCopyFromWhatsapp) return;
    const nextCountry = waCountry as PaymentCountry;
    setPayCountry(nextCountry);
    setPayNational(waNational);
    setPayE164(waE164);
    setNetworkLockedByUser(false);
    const detected = detectNetwork(nextCountry, waE164);
    setNetwork(detected || OPERATORS_BY_COUNTRY[nextCountry][0].id);
  };

  const buildWhatsappUrl = () => {
    const label = cohorte === 'mobile' ? 'Mobile (smartphone)' : 'Ordi (PC / Mac)';
    const parts = [
      `Bonjour MIDEESSI, je souhaite m'inscrire à MICODE (${label}).`,
      fullName.trim() ? `Nom : ${fullName.trim()}` : '',
      waE164 ? `WhatsApp : ${waE164}` : '',
      payE164 && payE164 !== waE164 ? `Paiement : ${payE164}` : '',
      email.trim() ? `Email : ${email.trim()}` : '',
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join('\n'))}`;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setShowWhatsappFallback(false);

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Indique ton nom complet.');
      return;
    }
    if (!waE164 || !isValidPhoneNumber(waE164, waCountry)) {
      setError('Indique un numéro WhatsApp valide (vérifie le pays et les chiffres).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Indique une adresse email valide.');
      return;
    }
    if (!payE164 || !isValidPhoneNumber(payE164, payCountry)) {
      setError('Indique un numéro Mobile Money valide pour le paiement.');
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (!API_BASE && SUPABASE_ANON_KEY) {
        headers.apikey = SUPABASE_ANON_KEY;
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
      }
      const response = await fetch(REGISTER_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          cohorte,
          fullName: cleanName,
          phone: waE164,
          paymentPhone: payE164,
          network,
          email: cleanEmail,
        }),
      });

      const payload = await response.json().catch(() => ({} as Record<string, unknown>));

      if (!response.ok) {
        const code = typeof payload.code === 'string' ? payload.code : '';
        if (response.status === 503 || code === 'FEEXPAY_NOT_CONFIGURED' || code === 'DB_NOT_CONFIGURED') {
          setError('Le paiement en ligne est en cours d’activation. Tu peux réserver directement sur WhatsApp.');
          setShowWhatsappFallback(true);
          return;
        }
        const message = typeof payload.error === 'string'
          ? payload.error
          : 'Impossible de lancer le paiement pour le moment.';
        setError(message);
        return;
      }

      const payUrl = typeof payload.payUrl === 'string' ? payload.payUrl : '';
      const reference = typeof payload.reference === 'string' ? payload.reference : '';

      if (reference) {
        try {
          sessionStorage.setItem('micode_last_ref', reference);
        } catch {
          // ignore storage restrictions
        }
      }

      if (payUrl && /^https:\/\//i.test(payUrl)) {
        window.location.href = payUrl;
        return;
      }

      if (reference) {
        navigate(`${ROUTES.MICODE_CONFIRMATION}?ref=${encodeURIComponent(reference)}`);
        return;
      }

      setError('Référence de paiement introuvable. Réessaie ou passe par WhatsApp.');
      setShowWhatsappFallback(true);
    } catch {
      setError('Connexion au serveur impossible. Tu peux finaliser ton inscription sur WhatsApp.');
      setShowWhatsappFallback(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO
        title="Inscription MICODE — MIDEESSI"
        description="Formation MICODE : 45 000 FCFA (15 000 FCFA / mois). Inscription : 5 000 FCFA."
        image="/og/apprendre.jpg"
      />

      <div className="min-h-screen bg-white text-[#0F172A] pt-[84px] pb-24 px-5 lg:px-10">
        <div className="mx-auto w-full max-w-[1120px] lg:grid lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:items-start lg:gap-14">
          {/* ── Colonne gauche : Inscription ── */}
          <div className="mx-auto w-full max-w-[520px] lg:mx-0">
            <Link
              to={ROUTES.APPRENDRE}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#191970] transition-colors mb-6"
            >
              <ArrowLeft size={16} />
              Retour à MICODE
            </Link>

            <h1
              className="font-extrabold tracking-tight text-[#191970]"
              style={{ fontSize: 'clamp(30px, 6vw, 42px)', lineHeight: 1.08 }}
            >
              Inscription
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              Clôture le 31 décembre 2026 à 23h59 · Début : mardi 5 janvier 2027.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
              {/* Question + deux vrais mockups cliquables */}
              <div>
                <p className="text-base font-semibold text-[#0F172A] mb-3.5">
                  Avec quoi voudrais-tu suivre la formation ?
                </p>
                <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                  <button
                    type="button"
                    onClick={() => setCohorte('mobile')}
                    aria-pressed={cohorte === 'mobile'}
                    className={`group relative flex flex-col items-center rounded-2xl border bg-white px-3 pt-5 pb-4 text-center transition-all duration-200 hover:-translate-y-0.5 ${
                      cohorte === 'mobile'
                        ? 'border-[#191970] ring-2 ring-[#191970]/20 shadow-[0_14px_32px_rgba(25,25,112,0.1)]'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <span
                      className={`absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full transition-all ${
                        cohorte === 'mobile'
                          ? 'bg-[#191970] text-white scale-100'
                          : 'border border-[#CBD5E1] bg-white text-transparent scale-95'
                      }`}
                      aria-hidden="true"
                    >
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <div className="flex h-[136px] sm:h-[164px] w-full items-center justify-center bg-white transition-transform duration-200 group-hover:scale-[1.03]">
                      <AppleImage
                        eager
                        src="/micode-device-mobile.webp"
                        alt="Smartphone — Cohorte Mobile"
                        className="h-full w-auto max-w-full object-contain mix-blend-multiply"
                        offsetY={10}
                      />
                    </div>
                    <span className="mt-3 text-sm sm:text-base font-bold text-[#0F172A]">
                      Smartphone
                    </span>
                    <span className="text-xs text-[#64748B]">Cohorte Mobile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCohorte('ordi')}
                    aria-pressed={cohorte === 'ordi'}
                    className={`group relative flex flex-col items-center rounded-2xl border bg-white px-3 pt-5 pb-4 text-center transition-all duration-200 hover:-translate-y-0.5 ${
                      cohorte === 'ordi'
                        ? 'border-[#191970] ring-2 ring-[#191970]/20 shadow-[0_14px_32px_rgba(25,25,112,0.1)]'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1] shadow-[0_2px_10px_rgba(15,23,42,0.03)]'
                    }`}
                  >
                    <span
                      className={`absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full transition-all ${
                        cohorte === 'ordi'
                          ? 'bg-[#191970] text-white scale-100'
                          : 'border border-[#CBD5E1] bg-white text-transparent scale-95'
                      }`}
                      aria-hidden="true"
                    >
                      <Check size={14} strokeWidth={3} />
                    </span>
                    <div className="flex h-[136px] sm:h-[164px] w-full items-center justify-center bg-white px-1 transition-transform duration-200 group-hover:scale-[1.03]">
                      <AppleImage
                        eager
                        src="/micode-device-pc.webp"
                        alt="Ordinateur — Cohorte Ordi"
                        className="max-h-full w-full object-contain mix-blend-multiply"
                        offsetY={10}
                      />
                    </div>
                    <span className="mt-3 text-sm sm:text-base font-bold text-[#0F172A]">
                      Ordinateur
                    </span>
                    <span className="text-xs text-[#64748B]">Cohorte Ordi</span>
                  </button>
                </div>
              </div>

              {/* Nom complet */}
              <div>
                <label htmlFor="micode-fullname" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Nom complet
                </label>
                <input
                  id="micode-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. Jean Codjo"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#191970] focus:ring-2 focus:ring-[#191970]/15 transition-all"
                />
              </div>

              {/* WhatsApp (indépendant, international) */}
              <div>
                <label htmlFor="micode-whatsapp" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Numéro WhatsApp
                </label>
                <InternationalPhoneInput
                  id="micode-whatsapp"
                  value={waNational}
                  country={waCountry}
                  onChange={handleWhatsappChange}
                  disabled={submitting}
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="micode-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Email
                </label>
                <input
                  id="micode-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="toi@email.com"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#191970] focus:ring-2 focus:ring-[#191970]/15 transition-all"
                />
              </div>

              {/* Numéro de paiement Mobile Money séparé */}
              <div className="border-t border-[#EEF1F5] pt-5">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label htmlFor="micode-payment-phone" className="text-sm font-medium text-[#0F172A]">
                    Numéro de paiement Mobile Money
                  </label>
                  {canCopyFromWhatsapp && (
                    <button
                      type="button"
                      onClick={handleCopyWhatsappToPayment}
                      className="text-xs font-semibold text-[#191970] hover:underline whitespace-nowrap"
                    >
                      Même que WhatsApp
                    </button>
                  )}
                </div>

                <InternationalPhoneInput
                  id="micode-payment-phone"
                  value={payNational}
                  country={payCountry}
                  allowedCountries={PAYMENT_COUNTRIES}
                  onChange={handlePaymentPhoneChange}
                  disabled={submitting}
                  required
                />

                <div
                  className={`mt-2.5 grid gap-2 ${
                    availableOperators.length === 1
                      ? 'grid-cols-1'
                      : availableOperators.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-3'
                  }`}
                  role="group"
                  aria-label="Opérateur Mobile Money"
                >
                  {availableOperators.map((opt) => {
                    const active = network === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setNetwork(opt.id);
                          setNetworkLockedByUser(true);
                        }}
                        aria-pressed={active}
                        aria-label={opt.label}
                        title={opt.label}
                        className={`relative flex h-14 items-center justify-center rounded-xl border bg-white px-3 transition-all ${
                          active
                            ? 'border-[#191970] ring-2 ring-[#191970]/20 shadow-[0_8px_20px_rgba(25,25,112,0.08)]'
                            : 'border-[#E2E8F0] hover:border-[#CBD5E1] opacity-85 hover:opacity-100'
                        }`}
                      >
                        {active && (
                          <span
                            className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#191970] text-white"
                            aria-hidden="true"
                          >
                            <Check size={10} strokeWidth={3} />
                          </span>
                        )}
                        {opt.logo ? (
                          <img
                            src={opt.logo}
                            alt={opt.label}
                            className={opt.logoClass || 'h-9 w-auto object-contain'}
                            loading="eager"
                            decoding="async"
                          />
                        ) : (
                          <span className="text-xs font-semibold text-[#334155]">
                            {opt.label}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Résumé tarifaire minimal */}
              <div className="space-y-2 border-t border-[#EEF1F5] pt-4">
                <div className="flex items-baseline justify-between text-xs text-[#64748B]">
                  <span>Formation (3 mois)</span>
                  <span className="font-semibold text-[#334155]">
                    45 000 FCFA <span className="font-normal text-[#64748B]">(15 000 FCFA / mois)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#0F172A]">Inscription (à payer maintenant)</span>
                  <span className="text-lg font-extrabold text-[#191970]">
                    {REGISTRATION_FEE.toLocaleString('fr-FR')} FCFA
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <p>{error}</p>
                  {showWhatsappFallback && (
                    <a
                      href={buildWhatsappUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block font-semibold text-[#191970] underline"
                    >
                      Finaliser sur WhatsApp →
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_26px_rgba(25,25,112,0.2)] hover:bg-[#141560] disabled:opacity-65 transition-all"
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Envoi de la demande…
                  </>
                ) : (
                  'Payer 5 000 FCFA'
                )}
              </button>

              <p className="text-center text-xs text-[#64748B]">
                Mobile Money · Bénin, Togo, Côte d’Ivoire, Sénégal, Burkina, Congo
              </p>
            </form>
          </div>

          {/* ── Colonne droite (PC) : Validation avec pouce levé & clin d’œil ── */}
          <div className="hidden lg:flex lg:sticky lg:top-[84px] items-end justify-center pt-6">
            <div className="relative w-full max-w-[490px]">
              <AppleImage
                eager
                src="/micode-guide-wink.webp"
                alt="Validation MICODE avec pouce levé et clin d’œil"
                width={760}
                height={1013}
                className="block w-full h-auto object-contain select-none"
                offsetY={14}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, #FFFFFF 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default MicodeInscription;
