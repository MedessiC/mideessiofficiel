import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import SiteWebPresenterCanvas, {
  type HandAnchor,
  type PresenterState,
  type PresenterVideoSources,
} from './SiteWebPresenterCanvas';
import SiteWeb3DDevicesCanvas, {
  SITE_WEB_SPECS,
  type DevicesChoreoState,
  type SiteWebTypeKey,
} from './SiteWeb3DDevicesCanvas';

const PRESENTER_VIDEO_SOURCES: PresenterVideoSources = {
  talkMp4: '/media/presenter-talk-screen.mp4',
  dropMp4: '/media/presenter-drop.mp4',
  poster: '/media/presenter-talk-poster.jpg',
};

const POP_SEQUENCE = [
  'J’ai trouvé votre entreprise sur Google',
  'ChatGPT m’a recommandé votre entreprise',
  'Et j’ai commandé en ligne directement !',
] as const;

interface SiteWebShowcaseStageProps {
  initialSlug?: string;
}

const mapSlugToSiteType = (slug?: string): SiteWebTypeKey => {
  if (slug === 'site-e-commerce' || slug === 'e-commerce') return 'e-commerce';
  if (
    slug === 'application-web' ||
    slug === 'application-mobile'
  ) {
    return 'application-web';
  }
  return 'vitrine';
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth01 = (v: number) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

export default function SiteWebShowcaseStage({ initialSlug }: SiteWebShowcaseStageProps) {
  const navigate = useNavigate();
  const trackRef = useRef<HTMLDivElement | null>(null);

  const [siteType, setSiteType] = useState<SiteWebTypeKey>(() => mapSlugToSiteType(initialSlug));
  const [monthsPlan, setMonthsPlan] = useState<1 | 3>(3);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  // Live animation refs updated at 60fps
  const presenterStateRef = useRef<PresenterState>({
    enter: 0,
    playTalk: false,
    dropMix: 0,
    dropProgress: 0,
    opacity: 1,
    talkTime: 0,
    talkEnded: false,
  });

  const handAnchorRef = useRef<HandAnchor>({
    xNorm: 0.56,
    yNorm: 0.56,
    scale: 1,
  });

  const devicesChoreoRef = useRef<DevicesChoreoState>({
    phoneVisible: 0,
    dropProgress: 0,
    dockMix: 0,
    trioMix: 0,
    screenScroll: 0,
  });

  // Low-frequency UI snapshots for declarative DOM transitions
  const [phaseUI, setPhaseUI] = useState<{
    act5Visible: boolean;
    trioVisible: boolean;
    heroHidden: boolean;
    activeBubbleIdx: -1 | 0 | 1 | 2;
  }>({
    act5Visible: false,
    trioVisible: false,
    heroHidden: false,
    activeBubbleIdx: -1,
  });

  useEffect(() => {
    setSiteType(mapSlugToSiteType(initialSlug));
  }, [initialSlug]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastSnapKey = '';
    const mountAt = performance.now();

    const tick = (now: number) => {
      // 1. Measure normalised sticky scroll progress (0..1)
      let scrollP = 0;
      const trackEl = trackRef.current;
      if (trackEl) {
        const rect = trackEl.getBoundingClientRect();
        const scrollable = Math.max(1, trackEl.offsetHeight - window.innerHeight);
        scrollP = clamp01(-rect.top / scrollable);
      }

      // 2. Smooth auto-entrance on load (0 -> 720ms) + auto-start speech ONCE (~680ms, no scroll needed, never loops!)
      const sinceMount = (now - mountAt) / 1000;
      const enterMix = smooth01(sinceMount / 0.72);
      const playTalk = sinceMount >= 0.68 || scrollP >= 0.02;
      const talkTime = presenterStateRef.current.talkTime ?? 0;
      const talkEnded = Boolean(presenterStateRef.current.talkEnded);

      // Single bubble POP sequencer synced directly to slowed 0.58x speech (~6.8s total):
      // - Pop 0: video t 0.25..1.35s (~1.9s real) -> clean fade 1.35..1.60s
      // - Pop 1: video t 1.60..2.75s (~2.0s real) -> clean fade 2.75..3.00s
      // - Pop 2: video t >= 3.00s (stays cleanly on radiant thumbs-up pose!)
      // Scroll fallbacks also advance smoothly if a user scrolls straight down.
      let activeBubbleIdx: -1 | 0 | 1 | 2 = -1;
      if (scrollP < 0.26) {
        if (talkEnded || talkTime >= 3.00 || scrollP >= 0.19) {
          activeBubbleIdx = 2;
        } else if (talkTime >= 2.75) {
          activeBubbleIdx = -1;
        } else if (talkTime >= 1.60 || scrollP >= 0.12) {
          activeBubbleIdx = 1;
        } else if (talkTime >= 1.35) {
          activeBubbleIdx = -1;
        } else if (talkTime >= 0.25 || scrollP >= 0.05) {
          activeBubbleIdx = 0;
        }
      }

      const heroHidden = scrollP >= 0.26;

      // 3. Fluid crossfade from talking pose -> resting drop pose FIRST (0.22 -> 0.30),
      //    THEN smooth all-intra scroll scrub of the phone slipping out of her hand (0.26 -> 0.40),
      //    and fade presenter out cleanly BEFORE the 3D iPhone enters (zero double-phone overlap!).
      const dropMix = smooth01((scrollP - 0.22) / 0.08);
      const dropPhase = smooth01((scrollP - 0.26) / 0.14);
      const presenterFade = 1 - smooth01((scrollP - 0.35) / 0.06);

      presenterStateRef.current.enter = enterMix;
      presenterStateRef.current.playTalk = playTalk;
      presenterStateRef.current.dropMix = dropMix;
      presenterStateRef.current.dropProgress = dropPhase;
      presenterStateRef.current.opacity = presenterFade;

      // Three.js 3D iPhone catches the baton cleanly as presenter fades out (0.39 -> 0.46)
      const phone3DAppear = smooth01((scrollP - 0.39) / 0.07);
      const dockMix = smooth01((scrollP - 0.40) / 0.16);
      const trioMix = smooth01((scrollP - 0.72) / 0.22);

      devicesChoreoRef.current = {
        phoneVisible: phone3DAppear,
        dropProgress: dropPhase,
        dockMix,
        trioMix,
        screenScroll: (now * 0.00018 + scrollP * 0.9) % 1,
      };

      const act5Visible = scrollP >= 0.47 && scrollP < 0.70;
      const trioVisible = scrollP >= 0.76;

      const snapKey = [
        act5Visible ? 1 : 0,
        trioVisible ? 1 : 0,
        heroHidden ? 1 : 0,
        activeBubbleIdx,
      ].join('|');

      if (snapKey !== lastSnapKey) {
        lastSnapKey = snapKey;
        setPhaseUI({
          act5Visible,
          trioVisible,
          heroHidden,
          activeBubbleIdx,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const activeSpec = SITE_WEB_SPECS[siteType];
  const upfrontEstimate =
    monthsPlan === 1
      ? activeSpec.cashPrice
      : siteType === 'e-commerce'
      ? 50000
      : Math.round(activeSpec.cashPrice * 0.4);
  const monthlyEstimate =
    monthsPlan === 1
      ? activeSpec.cashPrice
      : Math.round((activeSpec.cashPrice - upfrontEstimate) / 2);

  return (
    <div className="sw-page-root">
      {/* Sticky Full-Screen Storytelling Track */}
      <section ref={trackRef} className="sw-sticky-track" aria-label="Présentation interactive Site Web">
        <div className="sw-sticky-viewport">
          {/* Layer 1: Responsive Grid Hero (Mobile: Titre -> Animation -> Description -> 2 CTAs | Desktop: Animation LEFT / Copy + 2 CTAs RIGHT) */}
          <div className="sw-hero-grid">
            {/* 1. Titre */}
            <div className={`sw-title-block ${phaseUI.heroHidden ? 'sw-copy-hidden' : ''}`}>
              <h1 className="sw-hero-headline">
                Votre marque mérite{' '}
                <span className="sw-headline-accent">sa place sur le web.</span>
              </h1>
            </div>

            {/* 2. Animation (Single compact POP bubble cleanly above presenter + Flow video) */}
            <div className="sw-anim-block">
              <SiteWebPresenterCanvas
                stateRef={presenterStateRef}
                handAnchorRef={handAnchorRef}
                videoSources={PRESENTER_VIDEO_SOURCES}
                isMobile={isMobile}
                bubbleSlot={
                  <div className="sw-bubble-slot" role="status" aria-live="polite">
                    <div
                      className={`sw-single-pop ${
                        phaseUI.activeBubbleIdx >= 0 && !phaseUI.heroHidden ? 'sw-single-pop-on' : ''
                      }`}
                    >
                      {phaseUI.activeBubbleIdx >= 0 ? POP_SEQUENCE[phaseUI.activeBubbleIdx] : POP_SEQUENCE[0]}
                    </div>
                  </div>
                }
              />
            </div>

            {/* 3. Description + 2 CTAs */}
            <div className={`sw-desc-cta-block ${phaseUI.heroHidden ? 'sw-copy-hidden' : ''}`}>
              <p className="sw-hero-subtitle">
                Un site moderne, rapide et visible sur Google comme sur les intelligences artificielles — conçu pour transformer vos visiteurs en clients.
              </p>
              <div className="sw-hero-cta-row">
                <button
                  type="button"
                  onClick={() => navigate(`/commander?offer=${siteType}`)}
                  className="sw-hero-cta-primary"
                >
                  Commander
                </button>
                <a href="#tarifs-acces" className="sw-hero-cta-secondary">
                  Voir les tarifs
                </a>
              </div>
            </div>
          </div>

          {/* Layer 2: True Three.js 3D Smartphone -> MacBook Pro & Tablet */}
          <SiteWeb3DDevicesCanvas
            choreoRef={devicesChoreoRef}
            handAnchorRef={handAnchorRef}
            siteType={siteType}
            isMobile={isMobile}
          />

          {/* Layer 3: Act 5 & Act 6 Controls */}
          <div className="sw-ui-overlay">

            {/* Act 5: "Tout type de site" — Right on Desktop, Below centered 3D Phone on Mobile */}
            <div className={`sw-act5-panel ${phaseUI.act5Visible ? 'sw-panel-visible' : 'sw-panel-hidden'}`}>
              <h2 className="sw-section-title">Tout type de site</h2>
              <p className="sw-section-lead">
                Choisissez l’expérience adaptée à votre objectif. L’écran s’ajuste en direct.
              </p>

              <div className="sw-type-pills" role="tablist" aria-label="Type de site web">
                {(Object.keys(SITE_WEB_SPECS) as SiteWebTypeKey[]).map((key) => {
                  const item = SITE_WEB_SPECS[key];
                  const active = key === siteType;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSiteType(key)}
                      className={`sw-type-pill ${active ? 'sw-type-pill-active' : ''}`}
                    >
                      {item.tabLabel}
                    </button>
                  );
                })}
              </div>

              <div className="sw-type-detail">
                <h3 className="sw-type-detail-title">{activeSpec.title}</h3>
                <p className="sw-type-detail-desc">{activeSpec.desc}</p>
              </div>
            </div>

            {/* Act 6: Trio Header + Interactive Synchronized Switcher */}
            <div className={`sw-act6-header ${phaseUI.trioVisible ? 'sw-panel-visible' : 'sw-panel-hidden'}`}>
              <h2 className="sw-trio-title">Mobile, tablette et ordinateur.</h2>
              <p className="sw-trio-subtitle">
                Votre site {activeSpec.domain} s’adapte automatiquement sur chaque écran de vos clients.
              </p>
              <div className="sw-type-pills sw-type-pills-centered" role="tablist" aria-label="Changer d’exemple sur les trois écrans">
                {(Object.keys(SITE_WEB_SPECS) as SiteWebTypeKey[]).map((key) => {
                  const item = SITE_WEB_SPECS[key];
                  const active = key === siteType;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSiteType(key)}
                      className={`sw-type-pill ${active ? 'sw-type-pill-active' : ''}`}
                    >
                      {item.tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clean subtle separator band between pure #FFFFFF showcase and #FAFAFA ACCÈS section */}
      <div className="h-[20px] bg-[#FAFAFA] w-full" aria-hidden="true" />

      {/* Section ACCÈS — Paiement progressif épuré style MIDEESSI */}
      <section id="tarifs-acces" className="sw-pricing-section">
        <div className="sw-pricing-container">
          <div className="sw-pricing-left">
            <h2 className="sw-pricing-heading">
              Votre site livré maintenant. Payé à votre rythme.
            </h2>
            <p className="sw-pricing-intro">
              Avec MIDEESSI ACCÈS, lancez votre présence en ligne sans immobiliser votre trésorerie.
            </p>

            {/* Choix de l'offre */}
            <div className="sw-config-block">
              <div className="sw-config-label">1. Type de solution</div>
              <div className="sw-type-pills">
                {(Object.keys(SITE_WEB_SPECS) as SiteWebTypeKey[]).map((key) => {
                  const spec = SITE_WEB_SPECS[key];
                  const active = key === siteType;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSiteType(key)}
                      className={`sw-type-pill ${active ? 'sw-type-pill-active' : ''}`}
                    >
                      {spec.tabLabel} · {spec.cashPrice.toLocaleString('fr-FR')} F
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Choix de la durée */}
            <div className="sw-config-block">
              <div className="sw-config-label">2. Échelonnement ACCÈS</div>
              <div className="sw-type-pills">
                {([3, 1] as const).map((m) => {
                  const active = monthsPlan === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMonthsPlan(m)}
                      className={`sw-type-pill ${active ? 'sw-type-pill-active' : ''}`}
                    >
                      {m === 1 ? 'Comptant (1x)' : 'Échelonné (3 tranches)'}
                    </button>
                  );
                })}
              </div>
            </div>

            <ul className="sw-guarantees-list">
              {[
                'Design sur mesure adapté mobile, tablette et ordinateur',
                'Nom de domaine & mise en ligne professionnelle inclus',
                'Optimisé pour Google (SEO) et recommandations IA',
                'Accompagnement direct sur WhatsApp après livraison',
              ].map((item) => (
                <li key={item} className="sw-guarantee-item">
                  <Check className="w-4 h-4 text-[#191970] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="sw-pricing-right">
            <div className="sw-price-domain">{activeSpec.domain}</div>
            <div className="sw-price-amount">
              {upfrontEstimate.toLocaleString('fr-FR')} <span className="sw-price-currency">FCFA</span>
              {monthsPlan > 1 && <span className="sw-price-per">1er versement</span>}
            </div>
            <p className="sw-price-sub">
              {monthsPlan === 1
                ? 'Paiement intégral à la commande · Transfert complet à la livraison'
                : `Puis 2 mensualités de ${monthlyEstimate.toLocaleString('fr-FR')} FCFA · Total ferme ${activeSpec.cashPrice.toLocaleString('fr-FR')} FCFA (contrat MIDEESSI ACCÈS)`}
            </p>

            <button
              type="button"
              onClick={() => navigate(`/commander?offer=${siteType}`)}
              className="sw-cta-primary"
            >
              Configurer et commander <ArrowRight className="w-4 h-4" />
            </button>

            <p className="sw-price-footnote">
              Déploiement rapide · Paiement sécurisé MTN MoMo, Moov Money & Celtiis Cash
            </p>
          </div>
        </div>
      </section>

      <div className="h-[20px] bg-white w-full" aria-hidden="true" />

      {/* Autres solutions MIDEESSI en liens éditoriaux sobres */}
      <section className="sw-other-solutions">
        <div className="sw-other-container">
          <div className="sw-other-label">Également disponible avec MIDEESSI</div>
          <div className="sw-other-links">
            <Link to="/solutions/automatisation-ia" className="sw-other-link">
              Automatisation IA <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/solutions/reseaux-sociaux" className="sw-other-link">
              Gestion Réseaux Sociaux <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/solutions/couverture-evenementielle" className="sw-other-link">
              Couverture Événementielle <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      <style>{`
        .sw-page-root {
          background-color: #FFFFFF;
          color: #111111;
          font-family: 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif;
          overflow-x: clip;
        }
        .sw-sticky-track {
          position: relative;
          height: 470vh;
          background-color: #FFFFFF;
        }
        .sw-sticky-viewport {
          position: sticky;
          top: 0;
          height: 100dvh;
          width: 100%;
          overflow: hidden;
          background-color: #FFFFFF;
        }
        /* Responsive Hero Grid — Desktop: presenter + single pop bubble LEFT / title + desc + 2 CTAs RIGHT */
        .sw-hero-grid {
          position: absolute;
          inset: 0;
          z-index: 15;
          max-width: 1180px;
          margin: 0 auto;
          padding: 76px 56px 24px;
          display: grid;
          grid-template-columns: minmax(320px, 42%) 1fr;
          grid-template-rows: 1fr 1fr;
          column-gap: 48px;
          align-items: center;
          pointer-events: none;
        }
        .sw-anim-block {
          grid-column: 1;
          grid-row: 1 / 3;
          align-self: end;
          display: flex;
          justify-content: center;
        }
        .sw-presenter-inline {
          display: flex;
          flex-direction: column;
          align-items: center;
          transition: opacity 0.25s ease;
        }
        .sw-bubble-slot {
          position: relative;
          z-index: 5;
          min-height: 44px;
          margin-bottom: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sw-single-pop {
          position: relative;
          background: #FFFFFF;
          color: #111111;
          border: 1px solid rgba(25, 25, 112, 0.12);
          box-shadow: 0 8px 22px rgba(25, 25, 112, 0.06), 0 1px 4px rgba(15, 23, 42, 0.03);
          border-radius: 999px;
          padding: 8px 16px;
          font-size: 0.78rem;
          font-weight: 500;
          line-height: 1.3;
          text-align: center;
          max-width: 340px;
          opacity: 0;
          transform: scale(0.84) translateY(6px);
          transition: opacity 0.22s ease, transform 0.28s cubic-bezier(0.22, 1.35, 0.36, 1);
        }
        .sw-single-pop-on {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
        .sw-single-pop::after {
          content: '';
          position: absolute;
          left: 50%;
          bottom: -5px;
          margin-left: -4.5px;
          width: 9px;
          height: 9px;
          background: #FFFFFF;
          border-right: 1px solid rgba(25, 25, 112, 0.12);
          border-bottom: 1px solid rgba(25, 25, 112, 0.12);
          transform: rotate(45deg);
        }
        .sw-presenter-frame {
          position: relative;
          height: min(69dvh, 560px);
          aspect-ratio: 540 / 980;
          transform-origin: center bottom;
          /* Exact pure #FFFFFF matches video canvas natively even on iOS Safari (no mix-blend-mode bug!) */
          background-color: #FFFFFF;
        }
        .sw-presenter-blink {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center bottom;
          pointer-events: none;
          z-index: 2;
        }
        .sw-presenter-media {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: center bottom;
          pointer-events: none;
          background-color: #FFFFFF;
          /* Invisible edge feathering ensures zero hard seam on any iOS/Android GPU color pipeline */
          -webkit-mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 84%, transparent 100%);
          mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 84%, transparent 100%);
        }
        .sw-presenter-drop {
          will-change: opacity;
        }
        .sw-devices-3d-host {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 20;
          pointer-events: none;
        }
        .sw-devices-3d-host canvas {
          width: 100% !important;
          height: 100% !important;
          display: block;
        }
        .sw-ui-overlay {
          position: absolute;
          inset: 0;
          z-index: 30;
          pointer-events: none;
        }
        .sw-title-block {
          grid-column: 2;
          grid-row: 1;
          align-self: end;
          text-align: left;
          max-width: 530px;
          padding-bottom: 8px;
          transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .sw-desc-cta-block {
          grid-column: 2;
          grid-row: 2;
          align-self: start;
          text-align: left;
          max-width: 500px;
          padding-top: 8px;
          pointer-events: auto;
          transition: opacity 0.35s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .sw-copy-hidden {
          opacity: 0;
          transform: translateY(-16px);
          pointer-events: none;
        }
        .sw-hero-headline {
          margin: 0;
          font-size: clamp(2rem, 4vw, 3.25rem);
          font-weight: 700;
          line-height: 1.1;
          letter-spacing: -0.028em;
          color: #111111;
        }
        .sw-headline-accent {
          color: #191970;
        }
        .sw-hero-subtitle {
          margin: 0;
          font-size: clamp(0.95rem, 1.15vw, 1.04rem);
          line-height: 1.65;
          font-weight: 400;
          color: #4B5563;
        }
        .sw-hero-cta-row {
          margin-top: 24px;
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          align-items: center;
        }
        .sw-hero-cta-primary {
          appearance: none;
          border: none;
          background: #191970;
          color: #FFFFFF;
          font-family: inherit;
          font-size: 0.92rem;
          font-weight: 600;
          padding: 13px 26px;
          border-radius: 999px;
          cursor: pointer;
          box-shadow: 0 8px 20px rgba(25, 25, 112, 0.16);
          transition: opacity 0.2s ease, transform 0.15s ease;
        }
        .sw-hero-cta-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .sw-hero-cta-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #FFFFFF;
          color: #191970;
          border: 1px solid rgba(25, 25, 112, 0.22);
          font-family: inherit;
          font-size: 0.92rem;
          font-weight: 600;
          padding: 12px 22px;
          border-radius: 999px;
          text-decoration: none;
          transition: border-color 0.2s ease, background 0.2s ease;
        }
        .sw-hero-cta-secondary:hover {
          border-color: #191970;
          background: rgba(25, 25, 112, 0.03);
        }

        /* Act 5 Panel ("Tout type de site") */
        .sw-act5-panel {
          position: absolute;
          right: max(5%, calc(50% - 540px));
          top: 50%;
          transform: translateY(-50%);
          width: min(44vw, 480px);
          transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .sw-panel-visible {
          opacity: 1;
          pointer-events: auto;
        }
        .sw-panel-hidden {
          opacity: 0;
          pointer-events: none;
          transform: translateY(-42%) !important;
        }
        .sw-section-title {
          margin: 0 0 10px;
          font-size: clamp(1.85rem, 3.2vw, 2.75rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.12;
          color: #111111;
        }
        .sw-section-lead {
          margin: 0 0 22px;
          font-size: 0.98rem;
          line-height: 1.6;
          color: #52525B;
        }

        .sw-type-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }
        .sw-type-pills-centered {
          justify-content: center;
          margin-top: 14px;
        }
        .sw-type-pill {
          pointer-events: auto;
          appearance: none;
          border: 1px solid rgba(25, 25, 112, 0.14);
          background: #FFFFFF;
          color: #1E293B;
          font-family: inherit;
          font-size: 0.84rem;
          font-weight: 600;
          padding: 9px 16px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
        }
        .sw-type-pill:hover {
          border-color: #191970;
          color: #191970;
        }
        .sw-type-pill-active {
          background: #191970;
          border-color: #191970;
          color: #FFFFFF;
        }
        .sw-type-pill-active:hover {
          color: #FFFFFF;
        }

        .sw-type-detail {
          margin-top: 22px;
          padding-top: 18px;
          border-top: 1px solid rgba(15, 23, 42, 0.09);
        }
        .sw-type-detail-title {
          margin: 0 0 6px;
          font-size: 1.15rem;
          font-weight: 700;
          color: #191970;
        }
        .sw-type-detail-desc {
          margin: 0;
          font-size: 0.95rem;
          line-height: 1.65;
          color: #3F3F46;
        }

        /* Act 6 Trio Header */
        .sw-act6-header {
          position: absolute;
          top: 84px;
          left: 50%;
          transform: translateX(-50%);
          width: min(92%, 680px);
          text-align: center;
          transition: opacity 0.45s ease, transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .sw-act6-header.sw-panel-hidden {
          transform: translate(-50%, -18px) !important;
        }
        .sw-trio-title {
          margin: 0 0 6px;
          font-size: clamp(1.5rem, 2.8vw, 2.35rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          color: #111111;
        }
        .sw-trio-subtitle {
          margin: 0;
          font-size: 0.92rem;
          color: #52525B;
        }

        /* ACCÈS Pricing Section (pure MIDEESSI editorial, zero ugly nested borders) */
        .sw-pricing-section {
          padding: 84px 20px;
          background-color: #FAFAFA;
        }
        .sw-pricing-container {
          max-width: 1060px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 1.25fr 0.9fr;
          gap: 56px;
          align-items: start;
        }
        .sw-pricing-heading {
          margin: 0 0 12px;
          font-size: clamp(1.85rem, 3.2vw, 2.7rem);
          font-weight: 700;
          line-height: 1.12;
          letter-spacing: -0.025em;
          color: #111111;
        }
        .sw-pricing-intro {
          margin: 0 0 32px;
          font-size: 1rem;
          line-height: 1.65;
          color: #52525B;
        }
        .sw-config-block {
          margin-bottom: 24px;
        }
        .sw-config-label {
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: #191970;
          margin-bottom: 10px;
        }
        .sw-guarantees-list {
          list-style: none;
          margin: 28px 0 0;
          padding: 24px 0 0;
          border-top: 1px solid rgba(15, 23, 42, 0.08);
          display: grid;
          gap: 12px;
        }
        .sw-guarantee-item {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          font-size: 0.92rem;
          color: #27272A;
        }
        .sw-pricing-right {
          background: #FFFFFF;
          padding: 36px;
          border-radius: 28px;
          box-shadow: 0 16px 48px rgba(15, 23, 42, 0.05);
        }
        .sw-price-domain {
          font-size: 0.84rem;
          font-weight: 700;
          color: #191970;
          margin-bottom: 8px;
        }
        .sw-price-amount {
          font-size: clamp(2.1rem, 3.5vw, 2.9rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.05;
          color: #111111;
        }
        .sw-price-currency {
          font-size: 1.05rem;
          font-weight: 700;
        }
        .sw-price-per {
          font-size: 1rem;
          font-weight: 600;
          color: #52525B;
          margin-left: 4px;
        }
        .sw-price-sub {
          margin: 10px 0 28px;
          font-size: 0.88rem;
          line-height: 1.5;
          color: #52525B;
        }
        .sw-cta-primary {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: #191970;
          color: #FFFFFF;
          font-family: inherit;
          font-size: 0.95rem;
          font-weight: 600;
          padding: 15px 24px;
          border-radius: 999px;
          border: none;
          cursor: pointer;
          transition: opacity 0.2s ease, transform 0.15s ease;
        }
        .sw-cta-primary:hover {
          opacity: 0.92;
          transform: translateY(-1px);
        }
        .sw-price-footnote {
          margin: 14px 0 0;
          text-align: center;
          font-size: 0.78rem;
          color: #71717A;
        }

        /* Other solutions bottom band */
        .sw-other-solutions {
          padding: 52px 20px;
          background-color: #FAFAFA;
        }
        .sw-other-container {
          max-width: 1060px;
          margin: 0 auto;
        }
        .sw-other-label {
          font-size: 0.8rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #71717A;
          margin-bottom: 16px;
        }
        .sw-other-links {
          display: flex;
          flex-wrap: wrap;
          gap: 12px 28px;
        }
        .sw-other-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 1rem;
          font-weight: 600;
          color: #111111;
          text-decoration: none;
          transition: color 0.2s ease;
        }
        .sw-other-link:hover {
          color: #191970;
        }

        /* Mobile & narrow-tablet stack: 1. Titre -> 2. Animation (bulle + présentatrice) -> 3. Description -> 4. 2 CTAs */
        @media (max-width: 767px) {
          .sw-hero-grid {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            padding: 68px 18px 86px;
            gap: 6px;
          }
          .sw-title-block {
            order: 1;
            align-self: center;
            width: 100%;
            text-align: center;
            max-width: 360px;
            padding-bottom: 0;
          }
          .sw-hero-headline {
            font-size: 1.54rem;
            line-height: 1.12;
          }
          .sw-anim-block {
            order: 2;
            align-self: center;
            width: 100%;
          }
          .sw-bubble-slot {
            min-height: 30px;
            margin-bottom: 6px;
          }
          .sw-single-pop {
            font-size: 0.69rem;
            padding: 6px 13px;
            max-width: 310px;
          }
          .sw-presenter-frame {
            height: min(37dvh, 296px);
          }
          .sw-desc-cta-block {
            order: 3;
            align-self: center;
            width: 100%;
            text-align: center;
            max-width: 360px;
            padding-top: 0;
          }
          .sw-hero-subtitle {
            font-size: 0.78rem;
            line-height: 1.44;
            max-width: 288px;
            margin: 0 auto;
          }
          .sw-hero-cta-row {
            margin-top: 10px;
            justify-content: center;
            flex-wrap: nowrap;
            gap: 8px;
          }
          .sw-hero-cta-primary,
          .sw-hero-cta-secondary {
            font-size: 0.82rem;
            padding: 10px 18px;
          }
          .sw-act5-panel {
            left: 50%;
            right: auto;
            top: auto;
            bottom: 104px;
            transform: translateX(-50%);
            width: min(90vw, 380px);
            text-align: center;
          }
          .sw-act5-panel.sw-panel-hidden {
            transform: translate(-50%, 14px) !important;
          }
          .sw-act5-panel .sw-type-pills {
            justify-content: center;
          }
          .sw-type-pill {
            font-size: 0.76rem;
            padding: 7px 12px;
          }
          .sw-type-detail {
            margin-top: 14px;
            padding-top: 12px;
          }
          .sw-act6-header {
            top: 74px;
          }
          .sw-pricing-section {
            padding: 56px 18px 110px;
          }
          .sw-pricing-container {
            grid-template-columns: 1fr;
            gap: 32px;
          }
          .sw-pricing-right {
            padding: 26px;
          }
          .sw-other-solutions {
            padding: 40px 18px 96px;
          }
        }

        /* Pop spring transition handled smoothly via CSS opacity/transform */
      `}</style>
    </div>
  );
}
