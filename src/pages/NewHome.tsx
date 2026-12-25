import { useEffect, useState, useRef, Fragment, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import lottie from 'lottie-web';
import { useProjects } from '../contexts/ProjectContext';
import { getRoute } from '../utils/routes';
import { ACCES_WHATSAPP_DISPLAY, buildWhatsAppAccesUrl } from '../data/accesOffer';
import { trackAccesWhatsAppContact } from '../utils/metaPixel';
import { EssorHandShowcase } from '../components/EssorHandShowcase';
import { EssorRichText } from '../components/EssorText';
import SEO from '../components/SEO';
import { WebsiteTrioShowcase } from '../components/WebsiteTrioShowcase';
import { HOME_SPOTLIGHTS, isSpotlightVisible, resolveSpotlight, type HomeSpotlightConfig } from '../data/homeSpotlight';

/* ============================================================
   TYPES
   ============================================================ */

/* ============================================================
   SECTION 1 — HERO
   ============================================================ */

function HeroSection({ hasLeadingSpotlight = false }: { hasLeadingSpotlight?: boolean }) {
  const navigate = useNavigate();
  useProjects();

  return (
    <section
      style={{
        backgroundColor: 'var(--color-bg-primary)',
        minHeight: 'auto',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-start',
        padding: hasLeadingSpotlight
          ? 'clamp(44px, 6.5vh, 68px) 0 clamp(36px, 5vh, 52px)'
          : 'clamp(88px, 14vh, 132px) 0 28px',
        overflow: 'hidden',
      }}
    >
      <style>{`
        .hero-acces-row {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 24px;
          width: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 24px;
          position: relative;
          z-index: 10;
          pointer-events: none;
        }
        .hero-acces-copy {
          width: 100%;
          max-width: 520px;
          text-align: center;
        }
        .hero-acces-cta-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          pointer-events: auto;
        }
        @media (max-width: 767px) {
          .hero-acces-cta-row .m-btn-primary,
          .hero-acces-cta-row .m-btn-secondary {
            padding: 11px 13px;
            font-size: 12.5px;
            gap: 5px;
            min-height: 42px;
            white-space: nowrap;
          }
        }
        .hero-acces-headwrap {
          margin-bottom: 14px;
        }
        .hero-acces-price-line {
          display: none;
          margin-bottom: 8px;
        }
        .hero-acces-subwrap {
          margin-bottom: 20px;
        }
        .hero-acces-media-mobile {
          width: 100%;
          max-width: 352px;
          margin: 0 auto 24px;
        }
        .hero-acces-media-desktop {
          display: none;
        }
        @media (min-width: 768px) {
          .hero-acces-row {
            padding: 0 48px;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            gap: 32px;
          }
          .hero-acces-copy {
            flex: 1 1 440px;
            max-width: 500px;
            text-align: left;
          }
          .hero-acces-cta-row {
            justify-content: flex-start;
            gap: 14px;
          }
          .hero-acces-headwrap {
            margin-bottom: 24px;
          }
          .hero-acces-price-line {
            display: block;
          }
          .hero-acces-subwrap {
            margin-bottom: 24px;
          }
          .hero-acces-media-mobile {
            display: none;
          }
          .hero-acces-media-desktop {
            display: block;
            flex: 1 1 480px;
            max-width: 540px;
          }
        }
      `}</style>

      <div className="relative">
        <div
          className="absolute inset-0 z-0 cursor-pointer"
          role="link"
          aria-label="Découvrir l'offre MIDEESSI ACCÈS"
          onClick={() => navigate(getRoute.acces())}
        />
        <div className="hero-acces-row">
          <div className="hero-acces-copy">
            <div className="hero-acces-headwrap">
              <p className="text-sm uppercase tracking-[0.26em] text-[var(--color-text-secondary)] mb-3.5">
                Offre ACCÈS
              </p>
              <h1
                className="font-bold"
                style={{
                  fontSize: hasLeadingSpotlight
                    ? 'clamp(28px, 4.1vw, 42px)'
                    : 'clamp(32px, 5.6vw, 54px)',
                  lineHeight: 1.08,
                  letterSpacing: '-0.03em',
                  color: 'var(--color-text-primary)',
                }}
              >
                <span style={{ display: 'block' }}>Besoin d’un site web ?</span>
                <span style={{ display: 'block', color: 'var(--color-brand)' }}>Obtenez-le et payez progressivement.</span>
              </h1>
            </div>

            <div className="hero-acces-subwrap">
              <p
                className="hero-acces-price-line font-semibold"
                style={{
                  fontSize: 'clamp(18px, 2.2vw, 25px)',
                  lineHeight: 1.25,
                  letterSpacing: '-0.01em',
                  color: 'var(--color-brand)',
                }}
              >
                À partir de <span className="font-bold">125 000 FCFA</span>.
              </p>
              <p
                className="font-medium"
                style={{
                  fontSize: 'clamp(14px, 1.8vw, 17px)',
                  lineHeight: 1.7,
                  color: 'var(--color-text-secondary)',
                }}
              >
                Paiement échelonné en 3 tranches dès 50 000 FCFA.
              </p>
            </div>

            <div className="hero-acces-media-mobile">
              <WebsiteTrioShowcase />
            </div>

            <div className="hero-acces-cta-row">
              <Link to={getRoute.accesContrat()} className="m-btn-secondary relative z-20 transition-transform duration-200 hover:scale-105 hover:shadow-xl">
                Voir les conditions
                <ArrowRight size={16} />
              </Link>
              <Link
                to={getRoute.acces()}
                className="m-btn-primary relative z-20 transition-transform duration-200 hover:scale-105 hover:shadow-xl cursor-pointer"
              >
                Lancer mon site
              </Link>
            </div>
            <div className="mt-3 pointer-events-auto relative z-20">
              <a
                href={buildWhatsAppAccesUrl("Bonjour MIDEESSI, je souhaite lancer mon site web avec l'offre ACCÈS. Pouvez-vous m'accompagner ?")}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  trackAccesWhatsAppContact({
                    source: 'home_hero_acces',
                    packSlug: 'mideessi-acces',
                    packName: 'MIDEESSI ACCES',
                    value: 125000,
                  });
                }}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4B5563] hover:text-[#191970] underline underline-offset-4 transition-colors"
              >
                Ou démarrer directement sur WhatsApp ({ACCES_WHATSAPP_DISPLAY})
              </a>
            </div>
          </div>

          <div className="hero-acces-media-desktop">
            <WebsiteTrioShowcase />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   FULLWIDTH CARD SECTION
   ============================================================ */

function ScrollTriggeredAnimation({
  animationSrc,
  imageSrc,
  imageAlt,
}: {
  animationSrc: string;
  imageSrc?: string;
  imageAlt: string;
}) {
  const animationRef = useRef<HTMLDivElement>(null);
  const [animationFailed, setAnimationFailed] = useState(false);

  useEffect(() => {
    const container = animationRef.current;
    if (!container || animationFailed) return;

    let isVisible = false;
    const animation = lottie.loadAnimation({
      container,
      renderer: 'svg',
      loop: false,
      autoplay: false,
      path: animationSrc,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet',
      },
    });
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updatePlayback = () => {
      if (motionQuery.matches) {
        animation.goToAndStop(0, true);
      } else if (isVisible) {
        animation.play();
      } else {
        animation.pause();
      }
    };
    const handleAnimationFailure = () => {
      console.error(`Unable to load animation: ${animationSrc}`);
      setAnimationFailed(true);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        updatePlayback();
      },
      {
        threshold: 0.25,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    observer.observe(container);
    animation.addEventListener('data_ready', updatePlayback);
    animation.addEventListener('data_failed', handleAnimationFailure);
    motionQuery.addEventListener('change', updatePlayback);
    return () => {
      observer.disconnect();
      animation.removeEventListener('data_ready', updatePlayback);
      animation.removeEventListener('data_failed', handleAnimationFailure);
      motionQuery.removeEventListener('change', updatePlayback);
      animation.destroy();
    };
  }, [animationSrc, animationFailed]);

  if (animationFailed && imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={imageAlt}
        width="1600"
        height="900"
        className="w-full h-full object-contain object-center"
      />
    );
  }

  return (
    <div
      ref={animationRef}
      role="img"
      aria-label={imageAlt}
      style={{ backgroundColor: '#F8FAFC' }}
      className="w-full h-full object-contain object-center transition-transform duration-700 ease-out group-hover:scale-105"
    />
  );
}

function FullwidthCardSection({
  to,
  external = false,
  imageSrc,
  animationSrc,
  customVisual,
  imageAlt,
  title,
  description,
  ctaLabel = 'Découvrir',
}: {
  to: string;
  external?: boolean;
  imageSrc?: string;
  animationSrc?: string;
  customVisual?: ReactNode;
  imageAlt: string;
  title: string;
  description: string;
  ctaLabel?: string;
}) {
  const cardBody = (
    <>
      <div className="px-6 pt-5 md:px-8 md:pt-6 text-center relative z-10">
        <h2
          className="font-bold mb-2"
          style={{
            fontSize: 'clamp(24px, 3.6vw, 36px)',
            color: '#111827',
            lineHeight: 1.1,
            letterSpacing: '-0.015em',
          }}
        >
          {title}
        </h2>
        <p className="text-sm md:text-base mx-auto" style={{ lineHeight: 1.5, color: '#000000', maxWidth: '520px' }}>
          {description}
        </p>
      </div>

      <div className="relative w-full h-[210px] sm:h-[250px] md:h-[270px] bg-[#F8FAFC] overflow-hidden mt-3 mb-4 flex items-center justify-center">
        {customVisual ? (
          customVisual
        ) : animationSrc ? (
          <ScrollTriggeredAnimation
            animationSrc={animationSrc}
            imageSrc={imageSrc}
            imageAlt={imageAlt}
          />
        ) : (
          <img
            src={imageSrc}
            alt={imageAlt}
            loading="lazy"
            width="1600"
            height="900"
            className="w-full h-full object-contain object-center transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
      </div>

      <div className="pb-5 md:pb-6 text-center relative z-10">
        <div
          className="relative z-10 inline-flex cursor-pointer items-center justify-center rounded-full bg-[#191970] px-5 py-2.5 font-semibold text-white transition-all duration-200 group-hover:scale-105"
          style={{ fontSize: '14px' }}
        >
          {ctaLabel}
        </div>
      </div>
    </>
  );

  const cardClassName =
    'group block w-full overflow-hidden bg-[#FAFAFA] shadow-[0_16px_40px_rgba(15,23,42,0.06)] transition-shadow duration-500 hover:shadow-[0_22px_60px_rgba(15,23,42,0.12)]';

  return (
    <section
      data-scroll-reveal
      style={{ backgroundColor: '#FAFAFA', paddingTop: 'clamp(16px, 2.5vh, 36px)', paddingBottom: 'clamp(16px, 2.5vh, 36px)' }}
    >
      <div className="w-full">
        {external ? (
          <a href={to} target="_blank" rel="noopener noreferrer" className={cardClassName}>
            {cardBody}
          </a>
        ) : (
          <Link to={to} className={cardClassName}>
            {cardBody}
          </Link>
        )}
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 2 — MIDEESSI SERVICES
   ============================================================ */

function ServicesSection() {
  return (
    <FullwidthCardSection
      to={getRoute.solutions()}
      imageSrc="/mideessi_services.webp"
      imageAlt="Illustration de services numériques MIDEESSI"
      title="Développez vos activités"
      description="Le numérique au cœur de vos activités pour être plus visible et plus performant."
    />
  );
}

function TrustBarSection() {
  const logos = ['JSD', 'MILLENIUM', 'PP INFORMATIQUE'];

  return (
    <section
      data-scroll-reveal
      style={{
        backgroundColor: '#FAFAFA',
        paddingTop: 'clamp(18px, 2vh, 28px)',
        paddingBottom: 'clamp(18px, 2vh, 28px)',
      }}
    >
      <div className="w-full px-0">
        <div className="px-5 py-6 md:px-12 md:py-8" style={{ backgroundColor: '#F5F5F7' }}>
          <p
            className="text-center uppercase tracking-[0.22em]"
            style={{ fontSize: '11px', color: '#5E6472', letterSpacing: '0.18em' }}
          >
            Nous les avons aidés
          </p>

          <div className="mt-5 flex gap-2 md:gap-4">
            {logos.map((logo) => (
              <div
                key={logo}
                className="flex min-w-0 flex-1 items-center justify-center px-2 py-3 md:px-4 md:py-5"
                style={{
                  backgroundColor: '#ECEEF4',
                  color: 'rgba(17, 17, 17, 0.38)',
                  fontSize: 'clamp(14px, 3vw, 30px)',
                  fontWeight: 700,
                  letterSpacing: '-0.08em',
                }}
              >
                {logo}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   SECTION 3 — MIDEESSI LEARN
   ============================================================ */

function LearnSection() {
  return (
    <FullwidthCardSection
      to={getRoute.apprendre()}
      animationSrc="/mideessi_learn_animation.json"
      imageSrc="/mideessi_learn.webp"
      imageAlt="Animation d’apprentissage numérique MIDEESSI"
      title="Formations et Livres"
      description="Accédez à des connaissances qui vous correspondent et vous font évoluer"
      ctaLabel="Apprendre"
    />
  );
}

/* ============================================================
   SECTION 4 — MIDEESSI LABS
   ============================================================ */

function LabsSection() {
  return (
    <FullwidthCardSection
      to={getRoute.laboratoire()}
      animationSrc="/mideessi_labs_animation.json"
      imageSrc="/mideessi_labs.webp"
      imageAlt="Illustration MIDEESSI Labs"
      title="Nos Innovations Maison"
      description="Découvrez nos solutions développées par notre équipe. Devenez bêta-testeur."
    />
  );
}

/* ============================================================
   SECTION 5 — CONTACT
   ============================================================ */

function renderSpotlightTitle(title: string, accent?: string) {
  if (!accent) return title;
  const idx = title.toLowerCase().indexOf(accent.toLowerCase());
  if (idx === -1) return title;
  const before = title.slice(0, idx);
  const match = title.slice(idx, idx + accent.length);
  const after = title.slice(idx + accent.length);
  return (
    <>
      {before}
      <span style={{ color: '#FFD700' }}>{match}</span>
      {after}
    </>
  );
}

function DarkSpotlightCard({
  item,
  isFirstOnPage = false,
}: {
  item: HomeSpotlightConfig;
  isFirstOnPage?: boolean;
}) {
  const navigate = useNavigate();
  const MAX_PULL_EFFECTIVE = 140;
  const UNLOCK_THRESHOLD = 0.62;
  const isPullEnabled = Boolean(item.cornerRibbon && !item.external);

  const [pullPx, setPullPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);

  const pullPxRef = useRef(0);
  pullPxRef.current = pullPx;

  const dragRef = useRef<{
    active: boolean;
    startY: number;
    moved: boolean;
    vibrated: boolean;
  }>({ active: false, startY: 0, moved: false, vibrated: false });

  const navTimerRef = useRef<number | null>(null);

  const launchMorph = () => {
    if (isMorphing) return;
    void import('./EssorShowcasePage');
    setIsDragging(false);
    setIsMorphing(true);
    setPullPx(MAX_PULL_EFFECTIVE + 34);
    if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    navTimerRef.current = window.setTimeout(() => {
      window.scrollTo(0, 0);
      navigate(item.href);
    }, 360);
  };

  useEffect(() => {
    return () => {
      if (navTimerRef.current) window.clearTimeout(navTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (ev: PointerEvent) => {
      if (!dragRef.current.active) return;
      const rawDy = Math.max(0, ev.clientY - dragRef.current.startY);
      if (rawDy > 5) dragRef.current.moved = true;
      const damped = rawDy <= 125 ? rawDy : 125 + (rawDy - 125) * 0.42;
      const clamped = Math.min(195, damped);
      const nextProgress = Math.min(1, clamped / MAX_PULL_EFFECTIVE);
      if (nextProgress >= UNLOCK_THRESHOLD && !dragRef.current.vibrated) {
        dragRef.current.vibrated = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
      }
      setPullPx(clamped);
    };

    const handleUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setIsDragging(false);
      const releasedProgress = Math.min(1, pullPxRef.current / MAX_PULL_EFFECTIVE);
      if (!dragRef.current.moved || releasedProgress >= UNLOCK_THRESHOLD) {
        launchMorph();
      } else {
        setPullPx(0);
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isDragging]);

  const handlePassPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!isPullEnabled || isMorphing) return;
    e.preventDefault();
    e.stopPropagation();
    void import('./EssorShowcasePage');
    dragRef.current = {
      active: true,
      startY: e.clientY,
      moved: false,
      vibrated: false,
    };
    setIsDragging(true);
  };

  const pullProgress = isMorphing ? 1 : Math.min(1, pullPx / MAX_PULL_EFFECTIVE);
  const unlocked = pullProgress >= UNLOCK_THRESHOLD;
  const heroOutAlpha = Math.max(0, 1 - pullProgress * 1.9);
  const showcaseInAlpha = Math.max(0, Math.min(1, (pullProgress - 0.14) / 0.82));

  return (
    <section
      {...(isFirstOnPage ? {} : { 'data-scroll-reveal': true })}
      className="relative overflow-hidden"
      style={{
        background: 'radial-gradient(85% 65% at 50% 42%, #1D2878 0%, #0B102E 54%, #050816 100%)',
        paddingTop: isFirstOnPage ? 'clamp(28px, 4.2vh, 46px)' : 'clamp(24px, 3.2vh, 40px)',
        paddingBottom: 'clamp(24px, 3.2vh, 38px)',
      }}
    >
      <style>{`
        @keyframes essorBeamSweepLeft {
          0%   { transform: rotate(-16deg) scaleY(1); opacity: 0.24; }
          50%  { transform: rotate(-7deg) scaleY(1.07); opacity: 0.44; }
          100% { transform: rotate(-16deg) scaleY(1); opacity: 0.24; }
        }
        @keyframes essorBeamSweepRight {
          0%   { transform: rotate(16deg) scaleY(1); opacity: 0.22; }
          50%  { transform: rotate(7deg) scaleY(1.07); opacity: 0.42; }
          100% { transform: rotate(16deg) scaleY(1); opacity: 0.22; }
        }
        .essor-beam-left {
          transform-origin: bottom center;
          animation: essorBeamSweepLeft 8s ease-in-out infinite;
        }
        .essor-beam-right {
          transform-origin: bottom center;
          animation: essorBeamSweepRight 9s ease-in-out infinite;
        }
        .essor-cta-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .essor-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-height: 40px;
          background-color: #FAFAFA;
          color: #191970;
          border: 1px solid #FAFAFA;
          border-radius: 9999px;
          padding: 11px 18px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1;
          text-decoration: none;
          white-space: nowrap;
          box-shadow: 0 2px 12px rgba(250, 250, 250, 0.14);
          transition: background-color 200ms ease, transform 120ms ease, box-shadow 200ms ease;
        }
        .essor-btn-primary:hover {
          background-color: #FFFFFF;
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(250, 250, 250, 0.22);
        }
        .essor-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          min-height: 40px;
          background-color: transparent;
          color: #FAFAFA;
          border: 1px solid rgba(250, 250, 250, 0.45);
          border-radius: 9999px;
          padding: 11px 18px;
          font-size: 12.5px;
          font-weight: 500;
          line-height: 1;
          text-decoration: none;
          white-space: nowrap;
          transition: background-color 200ms ease, border-color 200ms ease;
        }
        .essor-btn-secondary:hover {
          background-color: rgba(250, 250, 250, 0.08);
          border-color: rgba(250, 250, 250, 0.78);
        }
        @media (min-width: 640px) {
          .essor-cta-row {
            gap: 16px;
          }
          .essor-btn-primary,
          .essor-btn-secondary {
            min-height: 46px;
            padding: 14px 28px;
            font-size: 15px;
            gap: 8px;
          }
        }
        @keyframes essorPassSway {
          0%, 100% { transform: rotate(-1.8deg); }
          50%      { transform: rotate(1.8deg); }
        }
        @keyframes essorMetalSheen {
          0%   { transform: translateX(-140%) skewX(-24deg); opacity: 0; }
          25%  { opacity: 0.55; }
          55%  { transform: translateX(220%) skewX(-24deg); opacity: 0; }
          100% { transform: translateX(220%) skewX(-24deg); opacity: 0; }
        }
        @keyframes essorPullCue {
          0%, 70%, 100% { transform: translateY(0); opacity: 0.72; }
          85% { transform: translateY(2px); opacity: 1; }
        }
        .essor-vip-anchor {
          position: absolute;
          top: 0;
          right: 12px;
          z-index: 40;
          display: flex;
          flex-direction: column;
          align-items: center;
          transform-origin: top center;
          animation: essorPassSway 5.5s ease-in-out infinite;
          background: transparent;
          border: 0;
          padding: 0;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .essor-vip-anchor.is-pulling {
          animation: none !important;
        }
        .essor-vip-strap {
          width: 11px;
          height: 8px;
          background: linear-gradient(180deg, #997400 0%, #FFD700 100%);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        }
        .essor-vip-pull-cue {
          display: block;
          font-size: 9px;
          line-height: 1;
          font-weight: 900;
          margin-top: 2px;
          color: rgba(17, 24, 39, 0.72);
          animation: essorPullCue 2.8s ease-in-out infinite;
        }
        .essor-morph-phone {
          width: 114px;
          height: 230px;
          padding: 5px;
          border-radius: 22px;
        }
        @media (min-width: 640px) {
          .essor-morph-phone {
            width: 150px;
            height: 302px;
            padding: 7px;
            border-radius: 28px;
          }
        }
        .essor-vip-body {
          position: relative;
          overflow: hidden;
          width: 60px;
          padding: 7px 6px 8px;
          background: linear-gradient(155deg, #FFF199 0%, #FFD700 38%, #D6A400 88%, #B8860B 100%);
          border-radius: 6px;
          color: #111827;
          text-align: center;
          box-shadow: 0 12px 26px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.7);
          clip-path: polygon(
            0% 0%, 100% 0%, 100% 42%, 91% 50%, 100% 58%, 100% 100%,
            0% 100%, 0% 58%, 9% 50%, 0% 42%
          );
        }
        .essor-vip-eyelet {
          width: 6px;
          height: 6px;
          border-radius: 999px;
          margin: 0 auto 4px;
          background: #0B102E;
          border: 1.5px solid #997400;
          box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.6);
        }
        .essor-vip-label {
          display: block;
          font-size: 7.5px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          line-height: 1.15;
        }
        .essor-vip-sheen {
          position: absolute;
          inset: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.75), transparent);
          animation: essorMetalSheen 4.8s ease-in-out infinite;
        }
        @media (min-width: 640px) {
          .essor-vip-anchor {
            right: 26px;
          }
          .essor-vip-strap {
            width: 14px;
            height: 11px;
          }
          .essor-vip-body {
            width: 68px;
            padding: 10px 8px 11px;
          }
          .essor-vip-eyelet {
            width: 8px;
            height: 8px;
            margin-bottom: 6px;
          }
          .essor-vip-label {
            font-size: 9px;
            letter-spacing: 0.12em;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .essor-beam-left,
          .essor-beam-right,
          .essor-vip-anchor,
          .essor-vip-sheen,
          .essor-vip-pull-cue {
            animation: none !important;
          }
        }
      `}</style>

      {/* Fond progressif de la page de présentation essor.bj qui apparaît en tirant NOUVEAU */}
      {isPullEnabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: 'radial-gradient(85% 65% at 50% 42%, #1D2878 0%, #0B102E 54%, #050816 100%)',
            opacity: pullProgress,
            transition: isDragging ? 'none' : 'opacity 360ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      )}

      {/* Fin liseré de tension doré en haut lors du tirage */}
      {isPullEnabled && pullProgress > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 z-40"
          style={{
            height: '2.5px',
            width: `${Math.round(pullProgress * 100)}%`,
            background: unlocked
              ? 'linear-gradient(90deg, #FFF7CC 0%, #FFD700 60%, #FFFFFF 100%)'
              : 'linear-gradient(90deg, transparent 0%, #FFD700 100%)',
            boxShadow: unlocked ? '0 0 12px rgba(255, 215, 0, 0.85)' : 'none',
            transition: isDragging ? 'none' : 'width 380ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />
      )}

      {item.cornerRibbon && (
        isPullEnabled ? (
          <button
            type="button"
            aria-label={`${item.cornerRibbon} — tirer vers le bas ou appuyer pour ouvrir essor.bj`}
            onPointerDown={handlePassPointerDown}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                launchMorph();
              }
            }}
            className={`essor-vip-anchor ${isDragging || pullPx > 0 ? 'is-pulling' : ''}`}
            style={{
              cursor: isDragging ? 'grabbing' : 'grab',
            }}
          >
            <div
              className="essor-vip-strap"
              style={{
                height: `${Math.round(10 + pullPx)}px`,
                transition: isDragging ? 'none' : 'height 420ms cubic-bezier(0.34, 1.56, 0.64, 1)',
              }}
            />
            <div
              className="essor-vip-body"
              style={{
                transform: `rotate(${Math.min(7, pullProgress * 7).toFixed(2)}deg) scale(${(1 + pullProgress * 0.06).toFixed(3)})`,
                boxShadow: unlocked
                  ? '0 14px 30px rgba(255, 215, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.9)'
                  : undefined,
                transition: isDragging ? 'none' : 'transform 420ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 220ms ease',
              }}
            >
              <div className="essor-vip-sheen" />
              <div className="essor-vip-eyelet" />
              <span className="essor-vip-label">{unlocked ? 'OUVRIR' : item.cornerRibbon}</span>
              <span aria-hidden="true" className="essor-vip-pull-cue">↓</span>
            </div>
          </button>
        ) : (
          <div aria-label={item.cornerRibbon} className="essor-vip-anchor pointer-events-none">
            <div className="essor-vip-strap" />
            <div className="essor-vip-body">
              <div className="essor-vip-sheen" />
              <div className="essor-vip-eyelet" />
              <span className="essor-vip-label">{item.cornerRibbon}</span>
            </div>
          </div>
        )
      )}

      {/* Faisceaux scéniques lents en profondeur */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0 flex justify-center">
        <div
          className="essor-beam-left"
          style={{
            width: 'clamp(160px, 20vw, 260px)',
            height: '135%',
            marginLeft: '-112px',
            filter: 'blur(38px)',
            background: 'linear-gradient(to top, rgba(129, 140, 248, 0.24), rgba(165, 180, 252, 0.12), transparent)',
          }}
        />
        <div
          className="essor-beam-right"
          style={{
            width: 'clamp(160px, 20vw, 260px)',
            height: '135%',
            marginRight: '-112px',
            filter: 'blur(38px)',
            background: 'linear-gradient(to top, rgba(251, 191, 36, 0.20), rgba(253, 230, 138, 0.10), transparent)',
          }}
        />
      </div>

      {/* Carte cliquable sur toute la surface (hors CTA secondaires z-30) */}
      {item.external ? (
        <a
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${item.eyebrow ?? item.title} — ${item.ctaLabel}`}
          className="absolute inset-0 z-10 cursor-pointer"
        />
      ) : (
        <Link
          to={item.href}
          aria-label={`${item.eyebrow ?? item.title} — ${item.ctaLabel}`}
          className="absolute inset-0 z-10 cursor-pointer"
        />
      )}

      {/* En-tête court & parlant (laisse place progressivement à "De l’affiche aux billets." en tirant NOUVEAU) */}
      <div className="px-6 md:px-8 text-center relative z-20 pointer-events-none">
        <div
          style={{
            opacity: heroOutAlpha,
            transform: `translate3d(0, ${(-pullProgress * 18).toFixed(1)}px, 0)`,
            transition: isDragging ? 'none' : 'opacity 360ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {(item.logoSrc || item.eyebrow) && (
            <div className="inline-flex items-center justify-center gap-2 mb-3">
              {item.logoSrc && (
                <img
                  src={item.logoSrc}
                  alt="essor.bj"
                  className={item.eyebrow ? 'w-5 h-5 rounded-md object-cover' : 'w-7 h-7 rounded-lg object-cover'}
                  style={{ border: '1px solid rgba(255, 255, 255, 0.28)' }}
                />
              )}
              {item.eyebrow && (
                <span
                  className="font-bold uppercase"
                  style={{ fontSize: '12px', letterSpacing: '0.26em', color: '#FCD34D' }}
                >
                  {item.eyebrow}
                </span>
              )}
            </div>
          )}

          <h2
            className="font-bold text-white"
            style={{
              fontSize: isFirstOnPage
                ? 'clamp(32px, 5.2vw, 52px)'
                : 'clamp(24px, 3.6vw, 36px)',
              lineHeight: 1.06,
              letterSpacing: isFirstOnPage ? '-0.03em' : '-0.015em',
              textShadow: '0 4px 24px rgba(15, 23, 42, 0.5)',
            }}
          >
            {renderSpotlightTitle(item.title, item.titleAccent)}
          </h2>

          <p
            className="text-sm md:text-base mx-auto mt-2.5"
            style={{ lineHeight: 1.55, color: '#CBD5E1', maxWidth: '540px' }}
          >
            <EssorRichText
              text={item.description}
              linkClassName={pullProgress > 0.05 ? 'pointer-events-none relative z-30' : 'pointer-events-auto relative z-30 hover:opacity-85 transition-opacity'}
              linkStyle={{
                color: '#FCD34D',
                fontWeight: 600,
                textDecoration: 'underline',
                textUnderlineOffset: '3px',
                textDecorationColor: 'rgba(252, 211, 77, 0.7)',
              }}
            />
          </p>
        </div>

        {/* Aperçu émergent de la page /laboratoire/essor au fur et à mesure du tirage */}
        {isPullEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute text-center"
            style={{
              left: '24px',
              right: '24px',
              top: 0,
              opacity: showcaseInAlpha,
              transform: `translate3d(0, ${((1 - showcaseInAlpha) * 20).toFixed(1)}px, 0) scale(${(0.96 + showcaseInAlpha * 0.04).toFixed(3)})`,
              transition: isDragging ? 'none' : 'opacity 360ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <p
              className="text-xs font-bold mb-1.5"
              style={{ color: '#FFD700', letterSpacing: '0.08em' }}
            >
              essor.bj par MIDEESSI
            </p>
            <h2
              className="font-bold text-white"
              style={{
                fontSize: 'clamp(26px, 4.6vw, 52px)',
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
                paddingRight: '32px',
                paddingLeft: '32px',
              }}
            >
              De l’affiche aux billets.
            </h2>
            <p
              className="mx-auto mt-2"
              style={{
                fontSize: 'clamp(12.5px, 1.55vw, 17px)',
                lineHeight: 1.48,
                color: '#E2E8F0',
                maxWidth: 'min(36ch, calc(100% - 124px))',
              }}
            >
              Avec <span style={{ color: '#FFD700', fontWeight: 600 }}>essor.bj</span>, passez de l’affiche aux billets MoMo et jeux.
            </p>
          </div>
        )}
      </div>

      {/* Scène en profondeur : Main en verre & mockup essor.bj -> morph vers iPhone présentation */}
      <div className="relative w-full mt-3 mb-5 z-20 pointer-events-none">
        <div
          style={{
            opacity: Math.max(0.08, 1 - pullProgress * 1.15),
            transform: `scale(${(1 + pullProgress * 0.06).toFixed(3)}) translate3d(0, ${(pullProgress * 10).toFixed(1)}px, 0)`,
            transition: isDragging ? 'none' : 'opacity 360ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <EssorHandShowcase />
        </div>

        {isPullEnabled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{
              opacity: showcaseInAlpha,
              transform: `translate3d(0, ${((1 - showcaseInAlpha) * 26).toFixed(1)}px, 0) scale(${(0.9 + showcaseInAlpha * 0.1).toFixed(3)})`,
              transition: isDragging ? 'none' : 'opacity 360ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              className="essor-morph-phone"
              style={{
                background: 'linear-gradient(155deg, #24336B 0%, #10173A 100%)',
                border: '1.5px solid rgba(148, 163, 184, 0.48)',
                boxShadow: '0 26px 60px rgba(3, 6, 22, 0.6)',
                position: 'relative',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '13px',
                  transform: 'translateX(-50%)',
                  width: '44px',
                  height: '9px',
                  borderRadius: '999px',
                  backgroundColor: '#050814',
                  zIndex: 2,
                }}
              />
              <img
                src="/essor-screens/home.webp"
                alt=""
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: 'top',
                  borderRadius: '21px',
                  display: 'block',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Deux CTA standards MIDEESSI sur une seule ligne même sur mobile */}
      <div
        className="px-3 sm:px-6 essor-cta-row relative z-30 pointer-events-none"
        style={{
          opacity: heroOutAlpha,
          transform: `translate3d(0, ${(pullProgress * 12).toFixed(1)}px, 0)`,
          transition: isDragging ? 'none' : 'opacity 320ms ease, transform 360ms ease',
        }}
      >
        {item.external ? (
          <a href={item.href} target="_blank" rel="noopener noreferrer" className="essor-btn-primary pointer-events-auto">
            {item.ctaLabel}
          </a>
        ) : (
          <Link to={item.href} className="essor-btn-primary pointer-events-auto">
            {item.ctaLabel}
          </Link>
        )}

        {item.secondaryCtaLabel && item.secondaryHref && (
          item.secondaryExternal ? (
            <a
              href={item.secondaryHref}
              target="_blank"
              rel="noopener noreferrer"
              className="essor-btn-secondary pointer-events-auto"
            >
              {item.secondaryCtaLabel}
              <ArrowRight size={16} />
            </a>
          ) : (
            <Link to={item.secondaryHref} className="essor-btn-secondary pointer-events-auto">
              {item.secondaryCtaLabel}
              <ArrowRight size={16} />
            </Link>
          )
        )}
      </div>

      {/* Rideau plein écran fluide au relâchement vers /laboratoire/essor */}
      {isMorphing && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'radial-gradient(85% 65% at 50% 42%, #1D2878 0%, #0B102E 54%, #050816 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <p className="text-xs font-bold mb-2" style={{ color: '#FFD700', letterSpacing: '0.08em' }}>
            essor.bj par MIDEESSI
          </p>
          <p
            className="font-bold text-white"
            style={{ fontSize: 'clamp(32px, 5vw, 56px)', lineHeight: 1.06, letterSpacing: '-0.035em' }}
          >
            De l’affiche aux billets.
          </p>
          <div
            style={{
              marginTop: '28px',
              width: '164px',
              height: '332px',
              padding: '7px',
              borderRadius: '30px',
              background: 'linear-gradient(155deg, #24336B 0%, #10173A 100%)',
              border: '1.5px solid rgba(148, 163, 184, 0.48)',
              boxShadow: '0 28px 70px rgba(3, 6, 22, 0.65)',
              position: 'relative',
            }}
          >
            <img
              src="/essor-screens/home.webp"
              alt=""
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'top',
                borderRadius: '23px',
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}

function SpotlightSections({
  items,
  isFirstOnPage = false,
}: {
  items: HomeSpotlightConfig[];
  isFirstOnPage?: boolean;
}) {
  if (items.length === 0) return null;

  return (
    <>
      {items.map((item, idx) => {
        const cardIsFirst = isFirstOnPage && idx === 0;
        return (
          <Fragment key={item.id}>
            {!cardIsFirst && (
              <div className="mx-auto h-[20px] w-full bg-white" style={{ margin: '0 0 1px 0' }} />
            )}
            {item.theme === 'dark-stage' ? (
              <DarkSpotlightCard item={item} isFirstOnPage={cardIsFirst} />
            ) : (
              <FullwidthCardSection
                to={item.href}
                external={item.external}
                imageAlt={item.title}
                title={item.title}
                description={item.description}
                ctaLabel={item.ctaLabel}
                customVisual={<EssorHandShowcase />}
              />
            )}
          </Fragment>
        );
      })}
    </>
  );
}

export default function NewHome() {
  const now = new Date();
  const activeSpotlights = HOME_SPOTLIGHTS.filter((item) => isSpotlightVisible(item, now)).map((item) =>
    resolveSpotlight(item, now)
  );
  const topSpotlights = activeSpotlights.filter((item) => item.placement === 'top');
  const lowerSpotlights = activeSpotlights.filter((item) => item.placement === 'after-learn');
  const replacedLabsOnHome = activeSpotlights.some((item) => item.replacesLabsCard);
  useEffect(() => {
    const revealItems = document.querySelectorAll('[data-scroll-reveal]');

    if (!revealItems.length) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    revealItems.forEach((item) => observer.observe(item));

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <SEO
        title="MIDEESSI — Sites web, apps & formation tech (Bénin)"
        description="MIDEESSI conçoit des sites web, plateformes (ESSOR) et formations tech (MICODE, guides PDF) pour créateurs et entreprises au Bénin."
      />
      <style>{`
        [data-scroll-reveal] {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          transition: opacity 700ms cubic-bezier(0.2, 0, 0.2, 1), transform 700ms cubic-bezier(0.2, 0, 0.2, 1);
          will-change: opacity, transform;
        }

        [data-scroll-reveal].is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }

        @media (prefers-reduced-motion: reduce) {
          [data-scroll-reveal] {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      <div style={{ backgroundColor: '#FAFAFA' }}>
        {topSpotlights.length > 0 && (
          <>
            <SpotlightSections items={topSpotlights} isFirstOnPage />
            <div className="mx-auto h-[20px] w-full bg-white" style={{ margin: '0 0 1px 0' }} />
          </>
        )}
        <HeroSection hasLeadingSpotlight={topSpotlights.length > 0} />
        <div className="mx-auto h-[20px] w-full bg-white" style={{ margin: '0 0 1px 0' }} />
        <ServicesSection />
        <TrustBarSection />
        <div className="mx-auto h-[20px] w-full bg-white" style={{ margin: '0 0 1px 0' }} />
        <LearnSection />
        <SpotlightSections items={lowerSpotlights} />
        {!replacedLabsOnHome && (
          <>
            <div className="mx-auto h-[20px] w-full bg-white" style={{ margin: '0 0 1px 0' }} />
            <LabsSection />
          </>
        )}
      </div>
    </>
  );
}
