import { hasAnalyticsConsent } from './cookieConsent';

type GtagCommand = 'js' | 'config' | 'event' | 'consent';
type GtagFn = (command: GtagCommand, targetOrEvent: string | Date, params?: Record<string, unknown>) => void;

interface Ga4Window extends Window {
  dataLayer?: unknown[];
  gtag?: GtagFn;
}

const RAW_GA4_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID ?? '').trim();
const GA4_MEASUREMENT_ID = /^G-[A-Z0-9]{6,20}$/i.test(RAW_GA4_ID) ? RAW_GA4_ID : '';

let ga4Initialized = false;

export function isGa4Configured(): boolean {
  return Boolean(GA4_MEASUREMENT_ID);
}

/**
 * Initialise GA4 uniquement si VITE_GA4_MEASUREMENT_ID est configuré et que le visiteur a accepté la mesure d'audience.
 * Aucun identifiant fictif n'est injecté par défaut.
 */
export function initGa4(): void {
  if (!GA4_MEASUREMENT_ID || ga4Initialized || !hasAnalyticsConsent() || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  ga4Initialized = true;
  const win = window as Ga4Window;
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

export function trackGa4PageView(pagePath?: string): void {
  if (!GA4_MEASUREMENT_ID || !hasAnalyticsConsent() || typeof window === 'undefined') return;
  if (!ga4Initialized) initGa4();
  const win = window as Ga4Window;
  if (typeof win.gtag !== 'function') return;

  const resolvedPath = pagePath ?? `${window.location.pathname}${window.location.search}`;
  win.gtag('event', 'page_view', {
    page_path: resolvedPath,
    page_location: window.location.href,
    page_title: typeof document !== 'undefined' ? document.title : undefined,
  });
}

export function trackGa4Event(eventName: string, params?: Record<string, unknown>): void {
  if (!GA4_MEASUREMENT_ID || !hasAnalyticsConsent() || typeof window === 'undefined') return;
  if (!ga4Initialized) initGa4();
  const win = window as Ga4Window;
  if (typeof win.gtag !== 'function') return;

  win.gtag('event', eventName, params ?? {});
}
