import { supabaseConfig } from '../lib/supabase';
import { trackGa4Event } from './analytics';
import { hasMarketingConsent } from './cookieConsent';

export const META_PIXEL_ID = '1786432805790912';

type FbqFn = (
  command: 'init' | 'track' | 'trackCustom',
  eventNameOrId: string,
  params?: Record<string, unknown>,
  options?: { eventID?: string },
) => void;

type MetaCapiClientEventName = 'ViewContent' | 'InitiateCheckout' | 'Contact';

function getFbq(): FbqFn | null {
  if (typeof window === 'undefined' || !hasMarketingConsent()) return null;
  const candidate = (window as Window & { fbq?: FbqFn }).fbq;
  return typeof candidate === 'function' ? candidate : null;
}

export function createMetaEventId(prefix = 'EV'): string {
  const cleanPrefix = prefix.replace(/[^A-Z0-9_-]/gi, '').toUpperCase() || 'EV';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${cleanPrefix}-${crypto.randomUUID()}`;
  }
  return `${cleanPrefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createMetaCheckoutEventId(): string {
  return createMetaEventId('IC');
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function getMetaBrowserIds(): {
  fbp: string | null;
  fbc: string | null;
  sourceUrl: string | null;
} {
  if (typeof window === 'undefined') {
    return { fbp: null, fbc: null, sourceUrl: null };
  }
  const fbp = readCookie('_fbp');
  let fbc = readCookie('_fbc');
  if (!fbc) {
    try {
      const fbclid = new URLSearchParams(window.location.search).get('fbclid')?.trim();
      if (fbclid) {
        fbc = `fb.1.${Date.now()}.${fbclid}`;
      }
    } catch {
      // Ignore URL parse error
    }
  }
  return {
    fbp: fbp || null,
    fbc: fbc || null,
    sourceUrl: window.location.href || null,
  };
}

function sendAccesMetaCapiSignal(params: {
  eventName: MetaCapiClientEventName;
  eventId: string;
  contentId?: string;
  contentName: string;
  contentCategory?: string;
  value?: number;
  currency?: string;
  paymentMode?: string;
  source?: string;
}): void {
  if (typeof window === 'undefined' || !hasMarketingConsent() || !supabaseConfig.url || !supabaseConfig.anonKey) {
    return;
  }

  const endpoint = `${supabaseConfig.url}/functions/v1/acces-dossier`;
  const payload = JSON.stringify({
    action: 'track_meta_event',
    eventName: params.eventName,
    eventId: params.eventId,
    contentId: params.contentId,
    contentName: params.contentName,
    contentCategory: params.contentCategory || 'site_web',
    value: params.value,
    currency: params.currency || 'XOF',
    paymentMode: params.paymentMode,
    source: params.source,
    metaTracking: getMetaBrowserIds(),
  });

  try {
    void fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseConfig.anonKey,
      },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // Non-blocking analytics transport
    });
  } catch {
    // Ignore transport failure
  }
}

export function trackMetaPageView(): void {
  const fbq = getFbq();
  if (!fbq) return;
  fbq('track', 'PageView');
}

export function trackMetaViewContent(params: {
  contentId: string;
  contentName: string;
  contentCategory?: string;
  value: number;
  currency?: string;
  eventID?: string;
}): void {
  const fbq = getFbq();
  if (!fbq) return;
  const payload: Record<string, unknown> = {
    content_ids: [params.contentId],
    content_name: params.contentName,
    content_type: 'product',
    value: params.value,
    currency: params.currency || 'XOF',
  };
  if (params.contentCategory) {
    payload.content_category = params.contentCategory;
  }
  if (params.eventID) {
    fbq('track', 'ViewContent', payload, { eventID: params.eventID });
    return;
  }
  fbq('track', 'ViewContent', payload);
}

export function trackMetaInitiateCheckout(params: {
  contentId: string;
  contentName: string;
  contentCategory?: string;
  paymentMode?: string;
  value: number;
  currency?: string;
  eventID?: string;
}): void {
  const fbq = getFbq();
  if (!fbq) return;
  const payload: Record<string, unknown> = {
    content_ids: [params.contentId],
    content_name: params.contentName,
    content_type: 'product',
    num_items: 1,
    value: params.value,
    currency: params.currency || 'XOF',
  };
  if (params.contentCategory) payload.content_category = params.contentCategory;
  if (params.paymentMode) payload.payment_mode = params.paymentMode;
  if (params.eventID) {
    fbq('track', 'InitiateCheckout', payload, { eventID: params.eventID });
    return;
  }
  fbq('track', 'InitiateCheckout', payload);
}

export function trackMetaLead(params: {
  contentId: string;
  contentName: string;
  contentCategory?: string;
  paymentMode?: 'cash' | 'installment';
  value: number;
  currency?: string;
  reference?: string;
  eventID?: string;
}): void {
  const cleanRef = (params.reference || '').trim().toUpperCase();
  const storageKey = cleanRef ? `meta_pixel_lead_${cleanRef}` : '';
  if (storageKey) {
    try {
      if (localStorage.getItem(storageKey) === '1') return;
    } catch {
      // Ignore storage access errors
    }
  }

  const fbq = getFbq();
  if (!fbq) return;

  const payload: Record<string, unknown> = {
    content_ids: [params.contentId],
    content_name: params.contentName,
    content_category: params.contentCategory || 'site_web',
    content_type: 'product',
    value: params.value,
    currency: params.currency || 'XOF',
  };
  if (params.paymentMode) payload.payment_mode = params.paymentMode;
  if (cleanRef) payload.order_id = cleanRef;

  const eventID = params.eventID || (cleanRef ? `LEAD-${cleanRef}` : createMetaEventId('LEAD'));
  fbq('track', 'Lead', payload, { eventID });

  if (storageKey) {
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      // Ignore storage write errors
    }
  }
}

export function trackMetaContact(params: {
  contentName: string;
  contentCategory?: string;
  contentId?: string;
  paymentMode?: string;
  source?: string;
  value?: number;
  currency?: string;
  eventID?: string;
}): void {
  const fbq = getFbq();
  if (!fbq) return;

  const payload: Record<string, unknown> = {
    content_name: params.contentName,
    content_category: params.contentCategory || 'site_web',
    contact_channel: 'whatsapp',
  };
  if (params.contentId) payload.content_ids = [params.contentId];
  if (params.paymentMode) payload.payment_mode = params.paymentMode;
  if (params.source) payload.source = params.source;
  if (typeof params.value === 'number' && params.value > 0) {
    payload.value = params.value;
    payload.currency = params.currency || 'XOF';
  }

  if (params.eventID) {
    fbq('track', 'Contact', payload, { eventID: params.eventID });
    return;
  }
  fbq('track', 'Contact', payload);
}

export function trackMetaPurchaseOnce(params: {
  reference: string;
  contentId: string;
  contentName: string;
  value: number;
  currency?: string;
}): void {
  const cleanRef = (params.reference || '').trim().toUpperCase();
  if (!cleanRef) return;

  const storageKey = `meta_pixel_purchase_${cleanRef}`;
  try {
    if (localStorage.getItem(storageKey) === '1') {
      return;
    }
  } catch {
    // Ignore storage access errors
  }

  const fbq = getFbq();
  if (!fbq) return;

  fbq(
    'track',
    'Purchase',
    {
      content_ids: [params.contentId],
      content_name: params.contentName,
      content_type: 'product',
      num_items: 1,
      value: params.value,
      currency: params.currency || 'XOF',
      order_id: cleanRef,
    },
    { eventID: cleanRef },
  );

  try {
    localStorage.setItem(storageKey, '1');
  } catch {
    // Ignore storage write errors
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// Parcours MIDEESSI Web / ACCÈS (Pixel + CAPI dédupliqués par event_id + GA4)
// ═══════════════════════════════════════════════════════════════════════════

export function trackAccesViewContent(params?: {
  packSlug?: string;
  packName?: string;
  value?: number;
}): string {
  const eventId = createMetaEventId('VC');
  const contentId = params?.packSlug || 'mideessi-acces';
  const contentName = params?.packName || 'MIDEESSI ACCES';
  const value = params?.value ?? 125000;

  trackMetaViewContent({
    contentId,
    contentName,
    contentCategory: 'site_web',
    value,
    currency: 'XOF',
    eventID: eventId,
  });

  sendAccesMetaCapiSignal({
    eventName: 'ViewContent',
    eventId,
    contentId,
    contentName,
    contentCategory: 'site_web',
    value,
    currency: 'XOF',
    source: 'acces_page',
  });

  trackGa4Event('view_item', {
    currency: 'XOF',
    value,
    items: [{ item_id: contentId, item_name: contentName, item_category: 'site_web' }],
  });

  return eventId;
}

export function trackAccesInitiateCheckout(params: {
  paymentMode: 'cash' | 'installment' | 'choose';
  packSlug?: string;
  packName?: string;
  value?: number;
  eventID?: string;
}): string {
  const eventId = params.eventID || createMetaEventId('IC');
  const contentId = params.packSlug || 'mideessi-acces';
  const modeLabel =
    params.paymentMode === 'cash'
      ? 'MIDEESSI Web — Paiement Comptant'
      : params.paymentMode === 'installment'
        ? 'MIDEESSI ACCES — Paiement Fractionné 3 Tranches'
        : 'MIDEESSI ACCES — Sélection Formule';
  const contentName = params.packName ? `${modeLabel} (${params.packName})` : modeLabel;
  const value = params.value ?? 125000;

  trackMetaInitiateCheckout({
    contentId,
    contentName,
    contentCategory: 'site_web',
    paymentMode: params.paymentMode,
    value,
    currency: 'XOF',
    eventID: eventId,
  });

  sendAccesMetaCapiSignal({
    eventName: 'InitiateCheckout',
    eventId,
    contentId,
    contentName,
    contentCategory: 'site_web',
    paymentMode: params.paymentMode,
    value,
    currency: 'XOF',
    source: 'acces_contrat_page',
  });

  trackGa4Event('begin_checkout', {
    currency: 'XOF',
    value,
    payment_mode: params.paymentMode,
    items: [{ item_id: contentId, item_name: contentName, item_category: 'site_web' }],
  });

  return eventId;
}

export function trackAccesLead(params: {
  reference: string;
  paymentMode: 'cash' | 'installment';
  packSlug: string;
  packName: string;
  value: number;
  eventID?: string;
}): string {
  const cleanRef = params.reference.trim().toUpperCase();
  const eventId = params.eventID || `LEAD-${cleanRef}`;
  const modeLabel = params.paymentMode === 'cash' ? 'Comptant' : 'ACCÈS 3 tranches';
  const contentName = `${params.packName} — ${modeLabel}`;

  // Le signal CAPI Lead est expédié côté serveur par acces-dossier avec le même eventId
  // afin de garantir l'attribution + déduplication 1:1 avec email/téléphone/nom hashés SHA-256.
  trackMetaLead({
    contentId: params.packSlug,
    contentName,
    contentCategory: 'site_web',
    paymentMode: params.paymentMode,
    value: params.value,
    currency: 'XOF',
    reference: cleanRef,
    eventID: eventId,
  });

  trackGa4Event('generate_lead', {
    currency: 'XOF',
    value: params.value,
    payment_mode: params.paymentMode,
    transaction_id: cleanRef,
    item_id: params.packSlug,
    item_name: contentName,
    item_category: 'site_web',
  });

  return eventId;
}

export function trackAccesWhatsAppContact(params: {
  source: string;
  packSlug?: string;
  packName?: string;
  paymentMode?: 'cash' | 'installment';
  value?: number;
}): string {
  const eventId = createMetaEventId('WA');
  const contentId = params.packSlug || 'mideessi-acces-whatsapp';
  const contentName = params.packName
    ? `WhatsApp MIDEESSI ACCES — ${params.packName}`
    : 'WhatsApp MIDEESSI ACCES';

  trackMetaContact({
    contentId,
    contentName,
    contentCategory: 'site_web',
    paymentMode: params.paymentMode,
    source: params.source,
    value: params.value,
    currency: 'XOF',
    eventID: eventId,
  });

  sendAccesMetaCapiSignal({
    eventName: 'Contact',
    eventId,
    contentId,
    contentName,
    contentCategory: 'site_web',
    paymentMode: params.paymentMode,
    source: params.source,
    value: params.value,
    currency: 'XOF',
  });

  trackGa4Event('contact', {
    method: 'whatsapp',
    source: params.source,
    payment_mode: params.paymentMode,
    content_name: contentName,
    content_category: 'site_web',
    value: params.value,
    currency: params.value ? 'XOF' : undefined,
  });

  return eventId;
}

export const trackMetaWhatsAppContact = trackAccesWhatsAppContact;
