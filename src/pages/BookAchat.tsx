import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, Loader2 } from 'lucide-react';
import { isValidPhoneNumber, type CountryCode } from 'libphonenumber-js';
import SEO from '../components/SEO';
import { createMetaCheckoutEventId, getMetaBrowserIds, trackMetaInitiateCheckout } from '../utils/metaPixel';
import AppleImage from '../components/AppleImage';
import PageLoader from '../components/PageLoader';
import InternationalPhoneInput, { type PhoneChangePayload } from '../components/InternationalPhoneInput';
import { supabase } from '../lib/supabase';
import {
  DEFAULT_BOOK_PRICE,
  getBookSlug,
  isBookUuid,
  normalizeBookCategory,
  slugifyBookTitle,
  type BookRecord,
} from '../utils/bookMeta';
import { getRoute, ROUTES } from '../utils/routes';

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

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const PURCHASE_ENDPOINT = SUPABASE_URL
  ? `${SUPABASE_URL}/functions/v1/book-purchase`
  : '/api/books/purchase';
const WHATSAPP_NUMBER = '2290164409691';

const BookAchat = () => {
  const { slug: routeParam } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [book, setBook] = useState<BookRecord | null>(null);
  const [loadingBook, setLoadingBook] = useState(true);
  const [bookError, setBookError] = useState('');

  const [fullName, setFullName] = useState('');
  const [waCountry, setWaCountry] = useState<CountryCode>('BJ');
  const [waNational, setWaNational] = useState('');
  const [payPhoneTouched, setPayPhoneTouched] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    finalAmount: number;
    remaining: number;
    maxUses: number;
  } | null>(null);
  const [autoPromoChecked, setAutoPromoChecked] = useState(false);
  const [waE164, setWaE164] = useState('');

  const [payCountry, setPayCountry] = useState<PaymentCountry>('BJ');
  const [payNational, setPayNational] = useState('');
  const [payE164, setPayE164] = useState('');
  const [network, setNetwork] = useState<FeexPayNetwork>('mtn');
  const [networkLockedByUser, setNetworkLockedByUser] = useState(false);

  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWhatsappFallback, setShowWhatsappFallback] = useState(false);
  const [useDifferentPaymentPhone, setUseDifferentPaymentPhone] = useState(false);
  const checkoutEventIdRef = useRef<string>(createMetaCheckoutEventId());
  const checkoutTrackedRef = useRef<boolean>(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const param = (routeParam || '').trim();
    if (!param) {
      setBookError('Guide introuvable.');
      setLoadingBook(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoadingBook(true);
        let data: BookRecord | null = null;

        if (isBookUuid(param)) {
          const res = await supabase.from('books').select('*').eq('id', param).maybeSingle();
          if (res.error) throw res.error;
          data = res.data as BookRecord | null;
        } else {
          const res = await supabase.from('books').select('*').eq('slug', param).maybeSingle();
          if (res.error && res.error.code !== '42703') throw res.error;
          data = (res.data as BookRecord | null) || null;

          if (!data) {
            const target = slugifyBookTitle(param);
            const { data: candidates } = await supabase.from('books').select('id, slug, title');
            const matched = (candidates || []).find(
              (row) =>
                row.slug === param ||
                row.slug === target ||
                slugifyBookTitle(row.title) === target,
            );
            if (matched?.id) {
              const fullRes = await supabase
                .from('books')
                .select('*')
                .eq('id', matched.id)
                .maybeSingle();
              if (fullRes.error) throw fullRes.error;
              data = fullRes.data as BookRecord | null;
            }
          }
        }

        if (cancelled) return;
        if (!data) {
          setBookError('Guide introuvable dans la bibliothèque.');
          return;
        }

        setBook(data);
        const canonical = getBookSlug(data);
        if (canonical && param !== canonical) {
          navigate(getRoute.libraryAchat(canonical), { replace: true });
        }
      } catch (err) {
        if (!cancelled) {
          setBookError(err instanceof Error ? err.message : 'Erreur lors du chargement du guide.');
        }
      } finally {
        if (!cancelled) setLoadingBook(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [routeParam, navigate]);

  const effectivePrice = useMemo(() => {
    const raw = Number(book?.price);
    return !Number.isNaN(raw) && raw >= DEFAULT_BOOK_PRICE ? raw : DEFAULT_BOOK_PRICE;
  }, [book?.price]);

  const displayPrice = appliedPromo ? appliedPromo.finalAmount : effectivePrice;
  const isFreePromo = Boolean(appliedPromo && appliedPromo.finalAmount === 0);

  const availableOperators = useMemo(
    () => OPERATORS_BY_COUNTRY[payCountry] || OPERATORS_BY_COUNTRY.BJ,
    [payCountry],
  );

  const canUseSamePhoneCountry = PAYMENT_COUNTRY_SET.has(waCountry);
  const canCopyFromWhatsapp = Boolean(waE164 && canUseSamePhoneCountry);

  const handleWhatsappChange = (payload: PhoneChangePayload) => {
    setWaCountry(payload.country);
    setWaNational(payload.national);
    setWaE164(payload.e164);

    if (!useDifferentPaymentPhone && PAYMENT_COUNTRY_SET.has(payload.country)) {
      setPayPhoneTouched(false);
      const nextCountry = payload.country as PaymentCountry;
      setPayCountry(nextCountry);
      setPayNational(payload.national);
      setPayE164(payload.e164);
      if (!networkLockedByUser) {
        const detected = detectNetwork(nextCountry, payload.e164);
        setNetwork(detected || OPERATORS_BY_COUNTRY[nextCountry][0].id);
      }
    }
  };

  const handlePaymentPhoneChange = (payload: PhoneChangePayload) => {
    const nextCountry = PAYMENT_COUNTRY_SET.has(payload.country)
      ? (payload.country as PaymentCountry)
      : payCountry;

    if (payload.national && (payload.national !== waNational || payload.country !== waCountry)) {
      setPayPhoneTouched(true);
    } else if (!payload.national) {
      setPayPhoneTouched(false);
    }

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
    setPayPhoneTouched(false);
    const nextCountry = waCountry as PaymentCountry;
    setPayCountry(nextCountry);
    setPayNational(waNational);
    setPayE164(waE164);
    setNetworkLockedByUser(false);
    const detected = detectNetwork(nextCountry, waE164);
    setNetwork(detected || OPERATORS_BY_COUNTRY[nextCountry][0].id);
  };

  const buildWhatsappUrl = () => {
    const title = book?.title || routeParam || 'Guide MIDEESSI';
    const parts = [
      `Bonjour MIDEESSI, je souhaite acheter le guide « ${title} » (${effectivePrice.toLocaleString('fr-FR')} FCFA).`,
      fullName.trim() ? `Nom : ${fullName.trim()}` : '',
      waE164 ? `WhatsApp : ${waE164}` : '',
      payE164 && payE164 !== waE164 ? `Paiement : ${payE164}` : '',
      email.trim() ? `Email : ${email.trim()}` : '',
    ].filter(Boolean);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join('\n'))}`;
  };

  const verifyPromoCode = async (targetBook: BookRecord, rawCode: string) => {
    const cleanCode = rawCode.trim().toUpperCase();
    if (!cleanCode) {
      setPromoError('Entre un code promo.');
      return;
    }

    setPromoLoading(true);
    setPromoError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (SUPABASE_ANON_KEY) {
        headers.apikey = SUPABASE_ANON_KEY;
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
      }
      const res = await fetch(PURCHASE_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          action: 'check_promo',
          bookSlug: getBookSlug(targetBook),
          promoCode: cleanCode,
        }),
      });
      const data = await res.json().catch(() => ({} as Record<string, unknown>));
      if (!res.ok || !data.ok) {
        setAppliedPromo(null);
        setPromoError(
          typeof data.error === 'string' ? data.error : 'Code promo invalide ou expiré.',
        );
        return;
      }
      setAppliedPromo({
        code: String(data.code || cleanCode),
        finalAmount: Number(data.finalAmount ?? effectivePrice),
        remaining: Number(data.remaining ?? 0),
        maxUses: Number(data.maxUses ?? 3),
      });
      setPromoError('');
    } catch {
      setPromoError('Impossible de vérifier le code pour le moment.');
    } finally {
      setPromoLoading(false);
    }
  };

  useEffect(() => {
    if (!book || autoPromoChecked) return;
    const urlPromo = (searchParams.get('promo') || searchParams.get('code') || '')
      .trim()
      .toUpperCase();
    if (!urlPromo) return;
    setAutoPromoChecked(true);
    setPromoOpen(true);
    setPromoInput(urlPromo);
    void verifyPromoCode(book, urlPromo);
  }, [book, autoPromoChecked, searchParams]);

  useEffect(() => {
    if (loadingBook || !book || promoLoading || checkoutTrackedRef.current) return;
    const hasUrlPromo = Boolean((searchParams.get('promo') || searchParams.get('code') || '').trim());
    if (hasUrlPromo && !autoPromoChecked) return;
    if (isFreePromo) return;
    checkoutTrackedRef.current = true;
    trackMetaInitiateCheckout({
      contentId: getBookSlug(book),
      contentName: book.title || 'Guide MIDEESSI',
      value: displayPrice,
      currency: 'XOF',
      eventID: checkoutEventIdRef.current,
    });
  }, [loadingBook, book, promoLoading, autoPromoChecked, isFreePromo, displayPrice, searchParams]);

  const handleApplyPromo = async () => {
    if (!book || promoLoading) return;
    await verifyPromoCode(book, promoInput);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!book) return;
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
    if (!isFreePromo && (!payE164 || !isValidPhoneNumber(payE164, payCountry))) {
      setError('Indique un numéro Mobile Money valide pour le paiement.');
      return;
    }

    const slug = getBookSlug(book);
    const checkoutEventId = checkoutEventIdRef.current;
    const metaTracking = getMetaBrowserIds();
    if (!isFreePromo && !checkoutTrackedRef.current) {
      checkoutTrackedRef.current = true;
      trackMetaInitiateCheckout({
        contentId: slug,
        contentName: book.title || 'Guide MIDEESSI',
        value: displayPrice,
        currency: 'XOF',
        eventID: checkoutEventId,
      });
    }
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (SUPABASE_ANON_KEY) {
        headers.apikey = SUPABASE_ANON_KEY;
        headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
      }

      const response = await fetch(PURCHASE_ENDPOINT, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          bookSlug: slug,
          fullName: cleanName,
          phone: waE164,
          ...(isFreePromo ? {} : { paymentPhone: payE164, network }),
          ...(appliedPromo ? { promoCode: appliedPromo.code } : {}),
          email: cleanEmail,
          checkoutEventId,
          metaTracking,
        }),
      });

      const payload = await response.json().catch(() => ({} as Record<string, unknown>));

      if (!response.ok) {
        const code = typeof payload.code === 'string' ? payload.code : '';
        if (payload.promoExhausted === true || code === 'EXHAUSTED') {
          setAppliedPromo(null);
          setPromoError(
            typeof payload.error === 'string'
              ? payload.error
              : 'Code promo épuisé — tarif normal rétabli.',
          );
        }
        if (response.status === 503 || code === 'FEEXPAY_NOT_CONFIGURED' || code === 'DB_NOT_CONFIGURED') {
          setError('Le paiement en ligne est momentanément indisponible. Tu peux finaliser sur WhatsApp.');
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
          sessionStorage.setItem(`book_last_ref_${slug}`, reference);
          sessionStorage.setItem('book_last_ref', reference);
        } catch {
          // ignore storage restrictions
        }
      }

      if (payUrl && /^https:\/\//i.test(payUrl)) {
        window.location.href = payUrl;
        return;
      }

      if (reference) {
        navigate(`${getRoute.libraryConfirmation(slug)}?ref=${encodeURIComponent(reference)}`);
        return;
      }

      setError('Référence de paiement introuvable. Réessaie ou passe par WhatsApp.');
      setShowWhatsappFallback(true);
    } catch {
      setError('Connexion au serveur impossible. Tu peux finaliser ton achat sur WhatsApp.');
      setShowWhatsappFallback(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingBook) {
    return <PageLoader />;
  }

  if (bookError || !book) {
    return (
      <div className="min-h-screen bg-white pt-[110px] px-5 text-center">
        <BookOpen className="w-12 h-12 text-[#CBD5E1] mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-[#191970]">Guide introuvable</h1>
        <p className="mt-2 text-sm text-[#64748B]">{bookError || 'Ce guide n’existe pas.'}</p>
        <Link
          to={ROUTES.LIBRARY}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#191970] px-6 py-3 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} />
          Retour à la bibliothèque
        </Link>
      </div>
    );
  }

  const bookSlug = getBookSlug(book);
  const categoryLabel = normalizeBookCategory(book.category);
  const lowerBookSlug = bookSlug.toLowerCase();
  const bookOgImage =
    lowerBookSlug === 'cybersecurite-les-bases-pour-comprendre'
      ? '/og/ebook-comprendre.jpg'
      : lowerBookSlug === 'cybersecurite-les-bases-pour-pratiquer'
        ? '/og/ebook-pratiquer.jpg'
        : book.cover_image;

  return (
    <>
      <SEO
        title={`Achat · ${book.title} — MIDEESSI`}
        description={`Achète le guide PDF ${book.title} (${effectivePrice.toLocaleString('fr-FR')} FCFA) par Mobile Money.`}
        image={bookOgImage}
      />

      <div className="min-h-screen bg-white text-[#0F172A] pt-[84px] pb-24 px-5 lg:px-10">
        <div className="mx-auto w-full max-w-[1120px] lg:grid lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:items-start lg:gap-14">
          {/* ── Colonne gauche : Achat ── */}
          <div className="mx-auto w-full max-w-[520px] lg:mx-0">
            <Link
              to={getRoute.libraryDetail(bookSlug)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#191970] transition-colors mb-6"
            >
              <ArrowLeft size={16} />
              Retour au guide
            </Link>

            <h1
              className="font-extrabold tracking-tight text-[#191970]"
              style={{ fontSize: 'clamp(30px, 6vw, 42px)', lineHeight: 1.08 }}
            >
              Achat
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {book.title}
              {book.pages ? ` · ${book.pages} pages` : ''} · PDF complet à télécharger immédiatement après paiement.
            </p>

            {/* Récapitulatif visuel du guide */}
            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#FAFAFA] p-3.5">
              <div className="h-[88px] w-[58px] shrink-0 overflow-hidden rounded-lg bg-[#191970] shadow-[0_8px_18px_rgba(25,25,112,0.16)]">
                {book.cover_image ? (
                  <AppleImage
                    eager
                    src={book.cover_image}
                    alt={book.title}
                    className="h-full w-full object-cover"
                    offsetY={6}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-white/60">
                    <BookOpen size={20} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {categoryLabel}
                  {book.level ? ` · ${book.level}` : ''}
                </p>
                <p className="mt-0.5 text-sm sm:text-base font-bold leading-snug text-[#0F172A] line-clamp-2">
                  {book.title}
                </p>
                <p className="mt-1 text-sm font-extrabold text-[#191970]">
                  {effectivePrice.toLocaleString('fr-FR')} FCFA
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              {/* Nom complet */}
              <div>
                <label htmlFor="book-fullname" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Nom complet
                </label>
                <input
                  id="book-fullname"
                  type="text"
                  autoComplete="name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex. Jean Codjo"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#191970] focus:ring-2 focus:ring-[#191970]/15 transition-all"
                />
              </div>

              {/* WhatsApp */}
              <div>
                <label htmlFor="book-whatsapp" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Numéro WhatsApp
                </label>
                <InternationalPhoneInput
                  id="book-whatsapp"
                  value={waNational}
                  country={waCountry}
                  onChange={handleWhatsappChange}
                  disabled={submitting}
                  required
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="book-email" className="block text-sm font-medium text-[#0F172A] mb-1.5">
                  Email
                </label>
                <input
                  id="book-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="toi@email.com"
                  className="w-full rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-base sm:text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#191970] focus:ring-2 focus:ring-[#191970]/15 transition-all"
                />
              </div>

              {/* Code promo discret (fermé par défaut) */}
              <div className="pt-1">
                {!promoOpen && !appliedPromo ? (
                  <button
                    type="button"
                    onClick={() => setPromoOpen(true)}
                    className="text-xs font-semibold text-[#191970] hover:underline"
                  >
                    Tu as un code promo ?
                  </button>
                ) : appliedPromo ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                    <span>
                      Code <strong>{appliedPromo.code}</strong> appliqué ·{' '}
                      <strong>
                        {appliedPromo.remaining}/{appliedPromo.maxUses}
                      </strong>{' '}
                      {appliedPromo.remaining > 1 ? 'places restantes' : 'place restante'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo(null);
                        setPromoInput('');
                        setPromoError('');
                      }}
                      className="font-semibold text-emerald-900 underline shrink-0"
                    >
                      Retirer
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Entre ton code promo"
                        disabled={promoLoading || submitting}
                        className="flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-[#0F172A] placeholder:normal-case placeholder:font-normal placeholder:text-[#94A3B8] outline-none focus:border-[#191970] focus:ring-2 focus:ring-[#191970]/15"
                      />
                      <button
                        type="button"
                        onClick={() => void handleApplyPromo()}
                        disabled={promoLoading || submitting}
                        className="rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
                      >
                        {promoLoading ? 'Vérif…' : 'Appliquer'}
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-xs font-medium text-red-600">{promoError}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Paiement Mobile Money : même numéro par défaut pour alléger sur mobile */}
              {!isFreePromo && (
              <div className="border-t border-[#EEF1F5] pt-4 space-y-3">
                {canUseSamePhoneCountry ? (
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 cursor-pointer">
                    <span className="text-xs sm:text-sm font-medium text-[#0F172A]">
                      Payer avec mon numéro WhatsApp{waNational ? ` (${waNational})` : ''}
                    </span>
                    <input
                      type="checkbox"
                      checked={!useDifferentPaymentPhone}
                      onChange={(e) => {
                        const useSame = e.target.checked;
                        setUseDifferentPaymentPhone(!useSame);
                        if (useSame) {
                          handleCopyWhatsappToPayment();
                        }
                      }}
                      className="h-4 w-4 shrink-0 rounded border-[#CBD5E1] text-[#191970] focus:ring-[#191970]"
                    />
                  </label>
                ) : null}

                {(!canUseSamePhoneCountry || useDifferentPaymentPhone) && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <label htmlFor="book-payment-phone" className="text-sm font-medium text-[#0F172A]">
                        Numéro de paiement Mobile Money
                      </label>
                      {canCopyFromWhatsapp && (
                        <button
                          type="button"
                          onClick={() => {
                            setUseDifferentPaymentPhone(false);
                            handleCopyWhatsappToPayment();
                          }}
                          className="text-xs font-semibold text-[#191970] hover:underline whitespace-nowrap"
                        >
                          Même que WhatsApp
                        </button>
                      )}
                    </div>

                    <InternationalPhoneInput
                      id="book-payment-phone"
                      value={payNational}
                      country={payCountry}
                      allowedCountries={PAYMENT_COUNTRIES}
                      onChange={handlePaymentPhoneChange}
                      disabled={submitting}
                      required
                    />
                  </div>
                )}

                <div>
                  <p className="mb-2 text-xs font-medium text-[#475569]">
                    Opérateur Mobile Money ({payCountry})
                  </p>
                  <div
                    className={`grid gap-2 ${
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
              </div>
              )}

              {/* Résumé tarifaire minimal */}
              <div className="space-y-2 border-t border-[#EEF1F5] pt-4">
                <div className="flex items-baseline justify-between text-xs text-[#64748B]">
                  <span>Format</span>
                  <span className="font-semibold text-[#334155]">
                    {!isFreePromo && book && getBookSlug(book) === 'cybersecurite-les-bases-pour-pratiquer'
                      ? '2 ebooks PDF complets'
                      : 'PDF numérique complet'}
                  </span>
                </div>
                {!isFreePromo && book && getBookSlug(book) === 'cybersecurite-les-bases-pour-pratiquer' && (
                  <div className="flex items-baseline justify-between gap-3 text-xs text-emerald-700">
                    <span className="font-medium">Bonus offert · Tome 1 « Les bases pour comprendre »</span>
                    <span className="font-bold shrink-0 whitespace-nowrap">0 FCFA</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-[#0F172A]">
                    {isFreePromo ? 'Offert avec code promo' : 'Achat (à payer maintenant)'}
                  </span>
                  <span className="text-lg font-extrabold text-[#191970]">
                    {isFreePromo && (
                      <span className="mr-2 text-xs font-semibold text-[#94A3B8] line-through">
                        {effectivePrice.toLocaleString('fr-FR')} FCFA
                      </span>
                    )}
                    {displayPrice.toLocaleString('fr-FR')} FCFA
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
                    {isFreePromo ? 'Préparation de ton PDF…' : 'Envoi de la demande…'}
                  </>
                ) : isFreePromo ? (
                  'Télécharger gratuitement (0 FCFA)'
                ) : (
                  `Payer ${displayPrice.toLocaleString('fr-FR')} FCFA`
                )}
              </button>

              <p className="text-center text-xs text-[#64748B]">
                {isFreePromo
                  ? 'Envoi immédiat du PDF par e-mail et téléchargement direct'
                  : 'Mobile Money · Bénin, Togo, Côte d’Ivoire, Sénégal, Burkina, Congo'}
              </p>

              <p className="text-center text-xs text-[#64748B]">
                Wave ou un souci de paiement ?{' '}
                <a
                  href={buildWhatsappUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#191970] underline hover:opacity-80 whitespace-nowrap"
                >
                  Finaliser sur WhatsApp →
                </a>
              </p>
            </form>
          </div>

          {/* ── Colonne droite (PC) : Grand livre 3D incliné posé sur un socle ── */}
          <div className="hidden lg:flex lg:sticky lg:top-[84px] items-center justify-center min-h-[calc(100vh-140px)]">
            <style>{`
              .ba-showcase {
                position: relative;
                width: 100%;
                max-width: 500px;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                padding: 40px 24px 36px;
              }
              .ba-studio-glow {
                position: absolute;
                left: 50%;
                top: 42%;
                width: 440px;
                height: 440px;
                transform: translate(-50%, -50%);
                border-radius: 9999px;
                background: radial-gradient(circle, rgba(25, 25, 112, 0.065) 0%, rgba(25, 25, 112, 0.02) 44%, transparent 72%);
                pointer-events: none;
              }
              .ba-perspective {
                position: relative;
                z-index: 20;
                perspective: 1800px;
                margin-bottom: -36px;
                padding-top: 8px;
              }
              .ba-book-3d {
                position: relative;
                width: 282px;
                height: 440px;
                transform-style: preserve-3d;
                transform-origin: center bottom;
                transform: rotateX(5deg) rotateY(24deg);
                transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
                will-change: transform;
              }
              .ba-showcase:hover .ba-book-3d {
                transform: rotateX(4deg) rotateY(16deg) translateY(-4px);
              }
              .ba-face {
                position: absolute;
                inset: 0;
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
              }
              .ba-pedestal {
                position: relative;
                z-index: 10;
                width: 408px;
                max-width: 96%;
                pointer-events: none;
              }
              .ba-pedestal-top {
                position: relative;
                height: 56px;
                width: 100%;
                clip-path: polygon(10% 0%, 90% 0%, 100% 100%, 0% 100%);
                background: linear-gradient(180deg, #E2E8F2 0%, #F1F5FA 54%, #FFFFFF 100%);
                box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.8);
              }
              .ba-pedestal-ao {
                position: absolute;
                left: 11%;
                right: 20%;
                top: 32px;
                height: 11px;
                border-radius: 9999px;
                background: radial-gradient(ellipse at 44% center, rgba(15, 23, 42, 0.56) 0%, rgba(15, 23, 42, 0.24) 52%, rgba(15, 23, 42, 0) 84%);
                filter: blur(3px);
                transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 460ms ease;
              }
              .ba-showcase:hover .ba-pedestal-ao {
                opacity: 0.65;
                transform: scaleX(0.94);
              }
              .ba-pedestal-cast {
                position: absolute;
                left: 28%;
                right: 8%;
                top: 18px;
                height: 24px;
                border-radius: 9999px;
                background: radial-gradient(ellipse at 26% 72%, rgba(25, 25, 112, 0.24) 0%, rgba(15, 23, 42, 0.08) 48%, rgba(15, 23, 42, 0) 84%);
                filter: blur(9px);
                transform: skewX(-28deg);
              }
              .ba-pedestal-front {
                height: 36px;
                width: 100%;
                border-radius: 2px 2px 6px 6px;
                background: linear-gradient(180deg, #FFFFFF 0%, #F1F4F9 52%, #DFE6F0 100%);
                border-top: 1px solid #FFFFFF;
                border-bottom: 1.5px solid #CBD5E1;
                box-shadow:
                  inset 14px 0 18px -14px rgba(15, 23, 42, 0.1),
                  inset -14px 0 18px -14px rgba(15, 23, 42, 0.14),
                  0 24px 44px -18px rgba(15, 23, 42, 0.22),
                  0 8px 18px -8px rgba(15, 23, 42, 0.1);
              }
              .ba-pedestal-floor {
                height: 22px;
                width: 96%;
                margin: -4px auto 0;
                border-radius: 9999px;
                background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.18) 0%, rgba(15, 23, 42, 0.05) 55%, rgba(15, 23, 42, 0) 80%);
                filter: blur(8px);
              }
              @media (prefers-reduced-motion: reduce) {
                .ba-book-3d, .ba-pedestal-ao {
                  transition: none !important;
                }
              }
            `}</style>

            <div className="ba-showcase">
              <div className="ba-studio-glow" aria-hidden="true" />

              <div className="ba-perspective">
                <div className="ba-book-3d">
                  {/* Face avant (couverture réelle du guide) */}
                  <div
                    className="ba-face overflow-hidden bg-[#191970]"
                    style={{
                      borderRadius: '2px 8px 8px 2px',
                      transform: 'translateZ(18px)',
                      boxShadow:
                        'inset 6px 0 12px rgba(0, 0, 0, 0.22), 0 12px 30px rgba(15, 23, 42, 0.14)',
                    }}
                  >
                    {book.cover_image ? (
                      <AppleImage
                        eager
                        src={book.cover_image}
                        alt={book.title}
                        className="block h-full w-full object-cover select-none"
                        offsetY={10}
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between bg-[#191970] p-7 text-white">
                        <span className="text-xs font-bold uppercase tracking-widest text-[#FFD700]">
                          {categoryLabel}
                        </span>
                        <p className="text-2xl font-extrabold leading-tight">{book.title}</p>
                        <span className="text-xs text-white/75">{book.author || 'MIDEESSI Learn'}</span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          'linear-gradient(108deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 34%, rgba(0,0,0,0.06) 100%)',
                      }}
                    />
                  </div>

                  {/* Dos relié gauche */}
                  <div
                    className="ba-face flex items-center justify-center bg-[#141560]"
                    style={{
                      width: 36,
                      left: -18,
                      right: 'auto',
                      transform: 'rotateY(-90deg)',
                      boxShadow: 'inset 0 0 12px rgba(0, 0, 0, 0.35)',
                      borderRadius: '3px 0 0 3px',
                    }}
                  >
                    <span
                      className="whitespace-nowrap text-[11px] font-bold tracking-[0.06em] text-[#FFD700]"
                      style={{
                        writingMode: 'vertical-rl',
                        transform: 'rotate(180deg)',
                      }}
                    >
                      {book.title.length > 32 ? `${book.title.slice(0, 30)}…` : book.title}
                    </span>
                  </div>

                  {/* 4e de couverture */}
                  <div
                    className="ba-face overflow-hidden bg-[#191970]"
                    style={{
                      borderRadius: '8px 2px 2px 8px',
                      transform: 'rotateY(180deg) translateZ(18px)',
                    }}
                  >
                    {book.back_cover_image && (
                      <img
                        src={book.back_cover_image}
                        alt=""
                        className="block h-full w-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                  </div>

                  {/* Tranche droite des pages */}
                  <div
                    className="ba-face"
                    style={{
                      width: 32,
                      top: 4,
                      bottom: 4,
                      left: 'auto',
                      right: -13,
                      transform: 'rotateY(90deg)',
                      background:
                        'repeating-linear-gradient(90deg, #F6F2E8 0px, #F6F2E8 2px, #E4DDCC 2px, #E4DDCC 3px)',
                      borderTop: '1px solid #D5CFBF',
                      borderBottom: '1px solid #D5CFBF',
                    }}
                  />

                  {/* Tranche supérieure des pages */}
                  <div
                    className="ba-face"
                    style={{
                      height: 32,
                      left: 2,
                      right: 4,
                      top: -13,
                      bottom: 'auto',
                      transform: 'rotateX(90deg)',
                      backgroundColor: '#F3EFE4',
                      border: '1px solid #D5CFBF',
                    }}
                  />

                  {/* Tranche inférieure */}
                  <div
                    className="ba-face"
                    style={{
                      height: 32,
                      left: 2,
                      right: 4,
                      top: 'auto',
                      bottom: -13,
                      transform: 'rotateX(-90deg)',
                      backgroundColor: '#E5DFD0',
                      border: '1px solid #D5CFBF',
                    }}
                  />
                </div>
              </div>

              {/* Socle blanc architectural */}
              <div className="ba-pedestal" aria-hidden="true">
                <div className="ba-pedestal-top">
                  <div className="ba-pedestal-cast" />
                  <div className="ba-pedestal-ao" />
                </div>
                <div className="ba-pedestal-front" />
                <div className="ba-pedestal-floor" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default BookAchat;
