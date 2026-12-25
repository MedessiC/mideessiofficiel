import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import {
  acceptAllCookies,
  applySavedConsentOnBoot,
  getCookieConsent,
  hasMadeConsentChoice,
  OPEN_COOKIE_SETTINGS_EVENT,
  rejectOptionalCookies,
  saveCookieConsent,
} from '../utils/cookieConsent';
import { initClarity, initGa4, trackGa4PageView, updateClarityConsent } from '../utils/analytics';

const ADSENSE_SCRIPT_ID = 'adsense-script';

function loadAdvertisingIfConsented(marketingAllowed: boolean): void {
  if (!marketingAllowed || typeof document === 'undefined') return;
  if (document.getElementById(ADSENSE_SCRIPT_ID)) return;

  const script = document.createElement('script');
  script.id = ADSENSE_SCRIPT_ID;
  script.async = true;
  script.src =
    'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2477743008037360';
  script.crossOrigin = 'anonymous';
  document.head.appendChild(script);
}

export default function CookieConsent() {
  const [showBanner, setShowBanner] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [marketingEnabled, setMarketingEnabled] = useState(true);

  useEffect(() => {
    applySavedConsentOnBoot();
    const existing = getCookieConsent();

    if (!existing) {
      const timer = window.setTimeout(() => setShowBanner(true), 600);
      return () => window.clearTimeout(timer);
    }

    setAnalyticsEnabled(existing.analytics);
    setMarketingEnabled(existing.marketing);
    if (existing.analytics) {
      initGa4();
      initClarity();
    } else {
      updateClarityConsent(false);
    }
    loadAdvertisingIfConsented(existing.marketing);
    return undefined;
  }, []);

  useEffect(() => {
    const handleOpenSettings = () => {
      const current = getCookieConsent();
      setAnalyticsEnabled(current ? current.analytics : true);
      setMarketingEnabled(current ? current.marketing : true);
      setShowModal(true);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    };
  }, []);

  const handleAcceptAll = () => {
    acceptAllCookies();
    initGa4();
    initClarity();
    trackGa4PageView();
    loadAdvertisingIfConsented(true);
    setAnalyticsEnabled(true);
    setMarketingEnabled(true);
    setShowBanner(false);
    setShowModal(false);
  };

  const handleRejectOptional = () => {
    rejectOptionalCookies();
    updateClarityConsent(false);
    setAnalyticsEnabled(false);
    setMarketingEnabled(false);
    setShowBanner(false);
    setShowModal(false);
  };

  const handleSaveCustom = () => {
    const saved = saveCookieConsent({
      analytics: analyticsEnabled,
      marketing: marketingEnabled,
    });
    if (saved.analytics) {
      initGa4();
      initClarity();
      trackGa4PageView();
    } else {
      updateClarityConsent(false);
    }
    loadAdvertisingIfConsented(saved.marketing);
    setShowBanner(false);
    setShowModal(false);
  };

  if (!showBanner && !showModal) {
    return null;
  }

  return (
    <>
      {/* Bandeau discret MIDEESSI V3 (dégagé au-dessus de la barre mobile, boutons 1 ligne) */}
      {showBanner && !showModal && (
        <aside
          role="dialog"
          aria-label="Gestion des cookies"
          className="fixed left-3 right-3 bottom-20 lg:bottom-5 lg:left-6 lg:right-auto lg:max-w-[540px] z-[60] bg-white border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 shadow-[0_12px_36px_rgba(17,17,17,0.10)]"
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#191970] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#111111]">
                  Vos préférences de confidentialité
                </p>
                <p className="text-xs leading-relaxed text-[#4B5563]">
                  MIDEESSI utilise des cookies essentiels au fonctionnement du site et, avec votre accord, des cookies de mesure d’audience et de suivi publicitaire.{' '}
                  <Link
                    to="/legal#cookies"
                    className="text-[#191970] font-medium underline underline-offset-2"
                  >
                    En savoir plus
                  </Link>
                </p>
              </div>

              {/* Boutons strictement sur 1 seule ligne sur mobile */}
              <div className="flex flex-nowrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="px-3.5 sm:px-4 py-2 rounded-full bg-[#191970] hover:bg-[#141560] text-white text-xs font-medium whitespace-nowrap transition-colors"
                >
                  Tout accepter
                </button>
                <button
                  type="button"
                  onClick={handleRejectOptional}
                  className="px-3 sm:px-4 py-2 rounded-full border border-[#191970] bg-white hover:bg-[#F3F4F6] text-[#191970] text-xs font-medium whitespace-nowrap transition-colors"
                >
                  Essentiels
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="px-2 py-2 text-xs font-medium text-[#4B5563] hover:text-[#111111] whitespace-nowrap transition-colors"
                >
                  Personnaliser
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Modale de personnalisation APDP Bénin / RGPD */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-modal-title"
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/40 p-3 sm:p-5 backdrop-blur-sm"
        >
          <div className="w-full max-w-[520px] bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 sm:px-6 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div>
                <h2 id="cookie-modal-title" className="text-base font-bold text-[#111111]">
                  Gérer mes préférences cookies
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Conformité APDP Bénin (Loi n° 2017-20) &amp; RGPD · Conservé 6 mois
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => {
                  setShowModal(false);
                  if (!hasMadeConsentChoice()) setShowBanner(true);
                }}
                className="p-1.5 rounded-full text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111111]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-5 sm:px-6 space-y-4 text-sm">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#111111]">Cookies essentiels</div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    Indispensables à la navigation, à la connexion client et à la sécurisation des contrats MIDEESSI ACCÈS.
                  </p>
                </div>
                <span className="text-xs font-medium text-[#15803D] whitespace-nowrap pt-0.5">
                  Toujours actifs
                </span>
              </div>

              <label className="flex items-start justify-between gap-4 pb-4 border-b border-[#E5E7EB] cursor-pointer">
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#111111]">Mesure d’audience</div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    Permet de comprendre les pages consultées et d’améliorer la clarté du site (Google Analytics / Consent Mode v2).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#191970] shrink-0 cursor-pointer"
                />
              </label>

              <label className="flex items-start justify-between gap-4 cursor-pointer">
                <div className="space-y-0.5">
                  <div className="font-semibold text-[#111111]">Publicité &amp; mesure Meta</div>
                  <p className="text-xs text-[#4B5563] leading-relaxed">
                    Permet d’évaluer l’efficacité de nos campagnes Facebook et Instagram (Meta Pixel &amp; Conversions API).
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={marketingEnabled}
                  onChange={(e) => setMarketingEnabled(e.target.checked)}
                  className="mt-1 h-4 w-4 accent-[#191970] shrink-0 cursor-pointer"
                />
              </label>
            </div>

            <div className="px-5 py-4 sm:px-6 bg-[#FAFAFA] border-t border-[#E5E7EB] flex flex-nowrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleRejectOptional}
                className="px-3.5 py-2 rounded-full border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#111111] text-xs font-medium whitespace-nowrap transition-colors"
              >
                Essentiels uniquement
              </button>
              <button
                type="button"
                onClick={handleSaveCustom}
                className="px-4 py-2 rounded-full bg-[#191970] hover:bg-[#141560] text-white text-xs font-medium whitespace-nowrap transition-colors"
              >
                Enregistrer mes choix
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
