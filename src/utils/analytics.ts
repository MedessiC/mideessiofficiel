import { supabaseConfig } from '../lib/supabase';
import { hasAnalyticsConsent } from './cookieConsent';

type GtagCommand = 'js' | 'config' | 'event' | 'consent';
type GtagFn = (command: GtagCommand, targetOrEvent: string | Date, params?: Record<string, unknown>) => void;
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

interface AnalyticsWindow extends Window {
  dataLayer?: unknown[];
  gtag?: GtagFn;
  clarity?: ClarityFn;
}

export type FirstPartyEventType =
  | 'page_view'
  | 'scroll_depth'
  | 'whatsapp_click'
  | 'cta_click'
  | 'acces_mode_select'
  | 'acces_lead';

export type AnalyticsDeviceType = 'mobile' | 'tablet' | 'desktop';

interface FirstTouchAttribution {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  referrer_host: string | null;
}

export interface FirstPartyEventOptions {
  path?: string;
  pageTitle?: string;
  scrollPct?: number;
  label?: string;
}

const DEFAULT_GA4_MEASUREMENT_ID = 'G-WZ7HS871M6';
const RAW_GA4_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID ?? DEFAULT_GA4_MEASUREMENT_ID).trim();
const GA4_MEASUREMENT_ID = /^G-[A-Z0-9]{6,20}$/i.test(RAW_GA4_ID) ? RAW_GA4_ID : '';

const DEFAULT_CLARITY_PROJECT_ID = 'zyrq26cnw2';
const RAW_CLARITY_ID = (import.meta.env.VITE_CLARITY_PROJECT_ID ?? DEFAULT_CLARITY_PROJECT_ID).trim();
const CLARITY_PROJECT_ID = /^[a-z0-9]{6,24}$/i.test(RAW_CLARITY_ID) ? RAW_CLARITY_ID : '';

const SESSION_ID_KEY = 'mideessi_analytics_sid_v1';
const ATTRIBUTION_KEY = 'mideessi_analytics_attr_v1';
const SCROLL_TRACKED_KEY = 'mideessi_analytics_scroll_v1';
const SCROLL_MILESTONES = [50, 90] as const;

let ga4Initialized = false;
let clarityInitialized = false;
let memorySessionId = '';
let lastPageViewKey = '';
let lastPageViewAt = 0;

function isAdminPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  return lower === '/admin' || lower.startsWith('/admin/');
}

function stripQueryAndHash(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0].split('#')[0].trim();
  if (!withoutQuery) return '/';
  const normalized = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  return normalized.length > 1 && normalized.endsWith('/') ? normalized.slice(0, -1) : normalized;
}

function cleanParam(value: string | null, maxLen: number): string | null {
  if (!value) return null;
  const cleaned = value.replace(/[<>]/g, '').trim().slice(0, maxLen);
  return cleaned || null;
}

function getDeviceType(): AnalyticsDeviceType {
  if (typeof window === 'undefined') return 'mobile';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function getOrCreateSessionId(): string {
  if (memorySessionId) return memorySessionId;

  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(SESSION_ID_KEY);
      if (stored && /^[a-zA-Z0-9_-]{8,80}$/.test(stored)) {
        memorySessionId = stored;
        return stored;
      }
    } catch {
      // Ignore restricted storage
    }
  }

  const generated =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `sid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;

  memorySessionId = generated;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SESSION_ID_KEY, generated);
    } catch {
      // Ignore storage quota errors
    }
  }
  return generated;
}

function extractCurrentReferrerHost(): string | null {
  if (typeof document === 'undefined' || !document.referrer) return null;
  try {
    const host = new URL(document.referrer).hostname.toLowerCase();
    const currentHost = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    if (
      !host ||
      host === currentHost ||
      host === 'mideessi.com' ||
      host === 'www.mideessi.com' ||
      host === 'localhost' ||
      host === '127.0.0.1'
    ) {
      return null;
    }
    return host.slice(0, 120);
  } catch {
    return null;
  }
}

function readStoredAttribution(): FirstTouchAttribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(ATTRIBUTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirstTouchAttribution>;
    return {
      utm_source: cleanParam(parsed.utm_source ?? null, 80),
      utm_medium: cleanParam(parsed.utm_medium ?? null, 80),
      utm_campaign: cleanParam(parsed.utm_campaign ?? null, 100),
      referrer_host: cleanParam(parsed.referrer_host ?? null, 120),
    };
  } catch {
    return null;
  }
}

/**
 * Persiste l'attribution first-touch (UTM + referrer externe) en sessionStorage
 * dès l'arrivée sur le site, sans aucun stockage de donnée personnelle.
 */
export function captureFirstTouchAttribution(): FirstTouchAttribution {
  const empty: FirstTouchAttribution = {
    utm_source: null,
    utm_medium: null,
    utm_campaign: null,
    referrer_host: null,
  };
  if (typeof window === 'undefined') return empty;

  const existing = readStoredAttribution();
  const hasExistingAttribution = Boolean(
    existing &&
      (existing.utm_source || existing.utm_medium || existing.utm_campaign || existing.referrer_host),
  );
  if (existing && hasExistingAttribution) {
    return existing;
  }

  let utmSource: string | null = null;
  let utmMedium: string | null = null;
  let utmCampaign: string | null = null;
  try {
    const params = new URLSearchParams(window.location.search);
    utmSource = cleanParam(params.get('utm_source'), 80)?.toLowerCase() ?? null;
    utmMedium = cleanParam(params.get('utm_medium'), 80)?.toLowerCase() ?? null;
    utmCampaign = cleanParam(params.get('utm_campaign'), 100);
    if (!utmSource && params.get('fbclid')) {
      utmSource = 'facebook';
      utmMedium = utmMedium ?? 'paid_social';
    } else if (!utmSource && params.get('gclid')) {
      utmSource = 'google';
      utmMedium = utmMedium ?? 'cpc';
    }
  } catch {
    // Ignore URL parse error
  }

  const next: FirstTouchAttribution = {
    utm_source: utmSource ?? existing?.utm_source ?? null,
    utm_medium: utmMedium ?? existing?.utm_medium ?? null,
    utm_campaign: utmCampaign ?? existing?.utm_campaign ?? null,
    referrer_host: existing?.referrer_host ?? extractCurrentReferrerHost(),
  };

  try {
    window.sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }

  return next;
}

export function isGa4Configured(): boolean {
  return Boolean(GA4_MEASUREMENT_ID);
}

export function isClarityConfigured(): boolean {
  return Boolean(CLARITY_PROJECT_ID);
}

/**
 * Initialise GA4 uniquement si VITE_GA4_MEASUREMENT_ID est configuré et que le visiteur a accepté la mesure d'audience.
 * Aucun identifiant fictif n'est injecté par défaut.
 */
export function initGa4(): void {
  if (
    !GA4_MEASUREMENT_ID ||
    ga4Initialized ||
    !hasAnalyticsConsent() ||
    typeof window === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return;
  }

  ga4Initialized = true;
  const win = window as AnalyticsWindow;
  win.dataLayer = win.dataLayer || [];
  if (typeof win.gtag !== 'function') {
    win.gtag = (...args: unknown[]) => {
      win.dataLayer?.push(args);
    };
  }

  const scriptId = 'mideessi-ga4-script';
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_MEASUREMENT_ID)}`;
    document.head.appendChild(script);
  }

  win.gtag('js', new Date());
  win.gtag('config', GA4_MEASUREMENT_ID, { send_page_view: false });
}

/**
 * Met à jour l'état de consentement Microsoft Clarity (true / false) selon le choix APDP/RGPD.
 */
export function updateClarityConsent(granted: boolean): void {
  if (typeof window === 'undefined') return;
  const win = window as AnalyticsWindow;
  if (typeof win.clarity === 'function') {
    win.clarity('consent', granted);
  }
}

/**
 * Initialise Microsoft Clarity uniquement après consentement "Mesure d'audience",
 * hors routes `/admin/*` et si VITE_CLARITY_PROJECT_ID est renseigné.
 */
export function initClarity(): void {
  if (
    !CLARITY_PROJECT_ID ||
    !hasAnalyticsConsent() ||
    typeof window === 'undefined' ||
    typeof document === 'undefined'
  ) {
    return;
  }

  if (isAdminPath(window.location.pathname)) {
    return;
  }

  const win = window as AnalyticsWindow;
  if (clarityInitialized) {
    updateClarityConsent(true);
    return;
  }

  clarityInitialized = true;
  if (typeof win.clarity !== 'function') {
    const stub: ClarityFn = (...args: unknown[]) => {
      (stub.q = stub.q || []).push(args);
    };
    win.clarity = stub;
  }

  const scriptId = 'mideessi-clarity-script';
  if (!document.getElementById(scriptId)) {
    const script = document.createElement('script');
    script.id = scriptId;
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(CLARITY_PROJECT_ID)}`;
    document.head.appendChild(script);
  }

  win.clarity('consent', true);
}

/**
 * Envoie un événement analytique first-party anonyme vers l'Edge Function `site-analytics`.
 * Strictement soumis au consentement "Mesure d'audience", hors `/admin/*`, non bloquant (`keepalive: true`).
 */
export function trackFirstPartyEvent(
  eventType: FirstPartyEventType,
  options?: FirstPartyEventOptions,
): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) return;
  if (!supabaseConfig.url || !supabaseConfig.anonKey) return;

  const cleanPath = stripQueryAndHash(options?.path ?? window.location.pathname);
  if (isAdminPath(cleanPath)) return;

  if (eventType === 'page_view') {
    const now = Date.now();
    if (cleanPath === lastPageViewKey && now - lastPageViewAt < 800) {
      return;
    }
    lastPageViewKey = cleanPath;
    lastPageViewAt = now;
  }

  const attribution = captureFirstTouchAttribution();
  const payload = {
    action: 'ingest',
    session_id: getOrCreateSessionId(),
    event_type: eventType,
    path: cleanPath,
    page_title: cleanParam(
      options?.pageTitle ?? (typeof document !== 'undefined' ? document.title : null),
      140,
    ),
    referrer_host: attribution.referrer_host,
    utm_source: attribution.utm_source,
    utm_medium: attribution.utm_medium,
    utm_campaign: attribution.utm_campaign,
    device_type: getDeviceType(),
    scroll_pct:
      eventType === 'scroll_depth' && typeof options?.scrollPct === 'number'
        ? Math.max(0, Math.min(100, Math.round(options.scrollPct)))
        : null,
    label: cleanParam(options?.label ?? null, 120),
  };

  try {
    void fetch(`${supabaseConfig.url}/functions/v1/site-analytics`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseConfig.anonKey,
      },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Transport analytique non bloquant
    });
  } catch {
    // Ignore transport failure
  }
}

function readTrackedScrollSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.sessionStorage.getItem(SCROLL_TRACKED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function persistTrackedScrollSet(set: Set<string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SCROLL_TRACKED_KEY, JSON.stringify(Array.from(set).slice(-80)));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Active le suivi automatique de profondeur de défilement (50 % et 90 %, 1 fois par page et par session).
 * Retourne une fonction de nettoyage à utiliser dans `useEffect`.
 */
export function setupScrollDepthTracking(pagePath?: string): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const cleanPath = stripQueryAndHash(pagePath ?? window.location.pathname);
  if (isAdminPath(cleanPath)) {
    return () => {};
  }

  const fired = readTrackedScrollSet();
  let rafPending = false;

  const evaluateScroll = () => {
    rafPending = false;
    if (!hasAnalyticsConsent()) return;

    const docEl = document.documentElement;
    const docHeight = Math.max(docEl.scrollHeight, document.body?.scrollHeight ?? 0);
    const viewportHeight = window.innerHeight || docEl.clientHeight || 0;
    if (docHeight <= 0 || docHeight - viewportHeight < 120) return;

    const pct = Math.min(100, Math.round(((window.scrollY + viewportHeight) / docHeight) * 100));
    let updated = false;

    for (const milestone of SCROLL_MILESTONES) {
      const key = `${cleanPath}::${milestone}`;
      if (pct >= milestone && !fired.has(key)) {
        fired.add(key);
        updated = true;
        trackFirstPartyEvent('scroll_depth', {
          path: cleanPath,
          scrollPct: milestone,
          label: `${milestone}%`,
        });
      }
    }

    if (updated) {
      persistTrackedScrollSet(fired);
    }
  };

  const onScroll = () => {
    if (rafPending) return;
    rafPending = true;
    window.requestAnimationFrame(evaluateScroll);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  return () => {
    window.removeEventListener('scroll', onScroll);
  };
}

function resolveEventLabel(params: Record<string, unknown> | undefined, fallback: string): string {
  const candidates = [params?.source, params?.label, params?.payment_mode, params?.content_name, params?.item_id];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim().slice(0, 120);
    }
  }
  return fallback;
}

export function trackGa4PageView(pagePath?: string): void {
  if (typeof window === 'undefined') return;
  captureFirstTouchAttribution();
  if (!hasAnalyticsConsent()) return;

  const resolvedPath = pagePath ?? `${window.location.pathname}${window.location.search}`;
  trackFirstPartyEvent('page_view', {
    path: resolvedPath,
    pageTitle: typeof document !== 'undefined' ? document.title : undefined,
  });

  if (!GA4_MEASUREMENT_ID) return;
  if (!ga4Initialized) initGa4();
  const win = window as AnalyticsWindow;
  if (typeof win.gtag !== 'function') return;

  win.gtag('event', 'page_view', {
    page_path: resolvedPath,
    page_location: window.location.href,
    page_title: typeof document !== 'undefined' ? document.title : undefined,
  });
}

export function trackGa4Event(eventName: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined' || !hasAnalyticsConsent()) return;

  if (
    eventName === 'contact_whatsapp' ||
    (eventName === 'contact' && params?.method === 'whatsapp')
  ) {
    trackFirstPartyEvent('whatsapp_click', {
      label: resolveEventLabel(params, 'whatsapp'),
    });
  } else if (eventName === 'generate_lead') {
    trackFirstPartyEvent('acces_lead', {
      label: resolveEventLabel(params, 'acces_lead'),
    });
  } else if (eventName === 'begin_checkout') {
    trackFirstPartyEvent('acces_mode_select', {
      label: resolveEventLabel(params, 'checkout'),
    });
  } else if (eventName === 'cta_click') {
    trackFirstPartyEvent('cta_click', {
      label: resolveEventLabel(params, 'cta'),
    });
  }

  if (!GA4_MEASUREMENT_ID) return;
  if (!ga4Initialized) initGa4();
  const win = window as AnalyticsWindow;
  if (typeof win.gtag !== 'function') return;

  win.gtag('event', eventName, params ?? {});
}
