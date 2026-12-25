/**
 * Gestionnaire central de consentement aux cookies — MIDEESSI TECH S.A.R.L.
 * Conforme APDP Bénin (Livre V, Loi n° 2017-20) et RGPD (Diaspora).
 * Synchronise Google Consent Mode v2 + Meta Pixel Consent API (`fbq('consent', ...)`).
 */

export interface CookieConsentPreferences {
  version: 1;
  essential: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

const STORAGE_KEY = 'mideessi_cookie_consent_v1';
const COOKIE_NAME = 'mideessi_consent';
const SIX_MONTHS_SECONDS = 60 * 60 * 24 * 180;
export const OPEN_COOKIE_SETTINGS_EVENT = 'mideessi:open-cookie-settings';
export const CONSENT_UPDATED_EVENT = 'mideessi:cookie-consent-updated';

type FbqConsentFn = (
  command: 'consent' | 'track',
  actionOrEvent: string,
  params?: Record<string, unknown>,
) => void;

type GtagConsentFn = (
  command: 'consent',
  action: 'default' | 'update',
  params: Record<string, string | number>,
) => void;

interface ConsentWindow extends Window {
  fbq?: FbqConsentFn;
  gtag?: GtagConsentFn;
  dataLayer?: unknown[];
}

function readConsentCookie(): Pick<CookieConsentPreferences, 'analytics' | 'marketing'> | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)mideessi_consent=([^;]+)/);
  if (!match) return null;
  const raw = decodeURIComponent(match[1]);
  const parts = raw.match(/^v1:a([01]):m([01])$/);
  if (!parts) return null;
  return {
    analytics: parts[1] === '1',
    marketing: parts[2] === '1',
  };
}

function writeConsentCookie(analytics: boolean, marketing: boolean): void {
  if (typeof document === 'undefined') return;
  const value = `v1:a${analytics ? 1 : 0}:m${marketing ? 1 : 0}`;
  const secureFlag = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${encodeURIComponent(value)}; path=/; max-age=${SIX_MONTHS_SECONDS}; SameSite=Lax${secureFlag}`;
}

export function getCookieConsent(): CookieConsentPreferences | null {
  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
      if (parsed && parsed.version === 1 && typeof parsed.analytics === 'boolean' && typeof parsed.marketing === 'boolean') {
        return {
          version: 1,
          essential: true,
          analytics: parsed.analytics,
          marketing: parsed.marketing,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fallback to cookie below
  }

  const fromCookie = readConsentCookie();
  if (fromCookie) {
    return {
      version: 1,
      essential: true,
      analytics: fromCookie.analytics,
      marketing: fromCookie.marketing,
      updatedAt: new Date().toISOString(),
    };
  }

  return null;
}

export function hasMadeConsentChoice(): boolean {
  return getCookieConsent() !== null;
}

export function hasAnalyticsConsent(): boolean {
  return getCookieConsent()?.analytics === true;
}

export function hasMarketingConsent(): boolean {
  return getCookieConsent()?.marketing === true;
}

function syncThirdPartyConsent(prefs: CookieConsentPreferences, triggerInitialPageView: boolean): void {
  if (typeof window === 'undefined') return;
  const win = window as ConsentWindow;

  // 1. Google Consent Mode v2
  win.dataLayer = win.dataLayer || [];
  if (typeof win.gtag !== 'function') {
    win.gtag = (...args: unknown[]) => {
      win.dataLayer?.push(args);
    };
  }
  win.gtag('consent', 'update', {
    ad_storage: prefs.marketing ? 'granted' : 'denied',
    ad_user_data: prefs.marketing ? 'granted' : 'denied',
    ad_personalization: prefs.marketing ? 'granted' : 'denied',
    analytics_storage: prefs.analytics ? 'granted' : 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
  });

  // 2. Meta Pixel Consent API
  if (typeof win.fbq === 'function') {
    win.fbq('consent', prefs.marketing ? 'grant' : 'revoke');
    if (prefs.marketing && triggerInitialPageView) {
      win.fbq('track', 'PageView');
    }
  }
}

export function saveCookieConsent(input: { analytics: boolean; marketing: boolean }): CookieConsentPreferences {
  const prev = getCookieConsent();
  const next: CookieConsentPreferences = {
    version: 1,
    essential: true,
    analytics: Boolean(input.analytics),
    marketing: Boolean(input.marketing),
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  writeConsentCookie(next.analytics, next.marketing);

  const newlyGrantedMarketing = next.marketing && !prev?.marketing;
  syncThirdPartyConsent(next, newlyGrantedMarketing);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CookieConsentPreferences>(CONSENT_UPDATED_EVENT, { detail: next }));
  }

  return next;
}

export function acceptAllCookies(): CookieConsentPreferences {
  return saveCookieConsent({ analytics: true, marketing: true });
}

export function rejectOptionalCookies(): CookieConsentPreferences {
  return saveCookieConsent({ analytics: false, marketing: false });
}

export function openCookiePreferences(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export function applySavedConsentOnBoot(): void {
  const saved = getCookieConsent();
  if (saved) {
    syncThirdPartyConsent(saved, false);
  }
}
