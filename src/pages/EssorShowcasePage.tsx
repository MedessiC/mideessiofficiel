import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import { Phone3DCanvas, type Phone3DSlotRefs } from '../components/Phone3DCanvas';
import { EssorDwellTheatre } from '../components/EssorDwellTheatre';
import { EssorRichText } from '../components/EssorText';
import { getRoute } from '../utils/routes';

interface EssorChapter {
  id: string;
  label: string;
  title: string;
  description: string;
  details: string;
  phoneSideDesktop: 'left' | 'right';
}

const CHAPTERS: EssorChapter[] = [
  {
    id: 'blehoun',
    label: 'Bléhoun · Création par affiche',
    title: 'L’IA vous facilite la vie.',
    description:
      'Glissez l’affiche réelle de votre événement dans Bléhoun : date, lieu et tarifs sont lus automatiquement pour publier votre billetterie en quelques secondes.',
    details: 'Affiche réelle · Drag & Drop · Événement en ligne',
    phoneSideDesktop: 'left',
  },
  {
    id: 'momo',
    label: 'Billetterie Mobile Money',
    title: 'Vendez vos billets. Encaissez sur MoMo.',
    description:
      'MTN Mobile Money, Moov Money ou Celtiis Cash : chaque participant règle son billet en trois gestes et reçoit son QR Code avec retrait automatique.',
    details: 'MTN MoMo · Moov Money · Celtiis Cash · QR Code anti-fraude',
    phoneSideDesktop: 'right',
  },
  {
    id: 'jeux',
    label: 'CachePass · Jeux autour de l’événement',
    title: 'Gagnez encore plus avec CachePass.',
    description:
      'Cachez des tickets sur une carte virtuelle : les joueurs cherchent dans la ville et peuvent acheter des indices payants pour augmenter les gains de votre événement.',
    details: 'Tickets cachés sur carte · Achat d’indices · Revenus événement',
    phoneSideDesktop: 'left',
  },
];

export default function EssorShowcasePage() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [activeChapter, setActiveChapter] = useState(0);
  const [dwellChapter, setDwellChapter] = useState<number | null>(null);
  const [dwellCaption, setDwellCaption] = useState<string | null>(null);
  const [frontHost, setFrontHost] = useState<HTMLDivElement | null>(null);

  const sectionRefs = useRef<(HTMLElement | null)[]>([null, null, null, null]);
  const mobileTrackRef = useRef<HTMLDivElement | null>(null);
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const controllerRef = useRef<Phone3DSlotRefs>({
    slots: [null, null, null, null],
    getProgress: () => {
      const vh = Math.max(1, window.innerHeight);

      if (isMobileRef.current) {
        const track = mobileTrackRef.current;
        if (!track) return 0;
        const rect = track.getBoundingClientRect();
        const startTop = 64;
        const scrollable = Math.max(1, rect.height - (vh - startTop));
        const scrolled = Math.max(0, startTop - rect.top);
        return Math.max(0, Math.min(3, (scrolled / scrollable) * 3));
      }

      const probe = window.scrollY + vh * 0.48;
      const secs = sectionRefs.current;
      const anchors = secs.map((sec, idx) => {
        if (!sec) return idx * vh;
        if (idx === 0) return vh * 0.48;
        return sec.offsetTop + sec.offsetHeight * 0.5;
      });

      if (probe <= anchors[0]) return 0;
      if (probe >= anchors[anchors.length - 1]) return anchors.length - 1;
      for (let i = 0; i < anchors.length - 1; i++) {
        if (probe >= anchors[i] && probe <= anchors[i + 1]) {
          const span = Math.max(1, anchors[i + 1] - anchors[i]);
          return i + (probe - anchors[i]) / span;
        }
      }
      return 0;
    },
    previewOutro: false,
    overrideScreenIndex: null,
  });

  const handleRequestScreen = useCallback((screenIdx: number | null) => {
    controllerRef.current.overrideScreenIndex = screenIdx;
  }, []);

  // Déclenchement après 3 secondes d'attention sur la section active
  useEffect(() => {
    setDwellChapter(null);
    setDwellCaption(null);
    controllerRef.current.overrideScreenIndex = null;

    const tid = window.setTimeout(() => {
      setDwellChapter(activeChapter);
    }, 3000);

    return () => window.clearTimeout(tid);
  }, [activeChapter]);

  useEffect(() => {
    document.title = 'essor.bj — De l’affiche aux billets | MIDEESSI';
    let lastIdx = -1;

    const onScroll = () => {
      const p = controllerRef.current.getProgress();
      const idx = Math.max(0, Math.min(3, Math.round(p)));
      if (idx !== lastIdx) {
        lastIdx = idx;
        setActiveChapter(idx);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isMobile]);

  const setSlotRef = (idx: number) => (el: HTMLDivElement | null) => {
    controllerRef.current.slots[idx] = el;
  };

  const setSectionRef = (idx: number) => (el: HTMLElement | null) => {
    sectionRefs.current[idx] = el;
  };

  const scrollToSection = (idx: number) => {
    if (isMobileRef.current) {
      const track = mobileTrackRef.current;
      if (!track) return;
      const vh = Math.max(1, window.innerHeight);
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - (vh - 64));
      const targetY = trackTop - 64 + (idx / 3) * scrollable;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      return;
    }

    const sec = sectionRefs.current[idx];
    if (!sec) return;
    window.scrollTo({ top: idx === 0 ? 0 : sec.offsetTop, behavior: 'smooth' });
  };

  const isStageChapter = activeChapter === 0;
  const mobileBgColor =
    activeChapter === 1
      ? '#FAFAFA'
      : activeChapter === 2
      ? '#F5F5F7'
      : isStageChapter
      ? '#050816'
      : '#191970';

  const mobileChapters = [
    {
      id: 'ouverture',
      label: 'essor.bj par MIDEESSI',
      logo: '/projects/essor-logo.png',
      title: 'Une expérience événementielle.',
      description:
        'Créez votre événement simplement, vendez vos billets et gagnez de l’argent avec votre événement à travers des jeux autour.',
      details: 'Défilez pour découvrir ↓',
      isDark: true,
      isHero: true,
      isFinal: false,
    },
    ...CHAPTERS.map((ch, idx) => ({
      id: ch.id,
      label: ch.label,
      logo: undefined,
      title: ch.title,
      description: ch.description,
      details: ch.details,
      isDark: idx === 2,
      isHero: false,
      isFinal: idx === 2,
    })),
  ];

  return (
    <>
      <SEO
        title="essor.bj — De l’affiche aux billets | MIDEESSI"
        description="Découvrez essor.bj par MIDEESSI : création d’événements par affiche avec Bléhoun, billetterie Mobile Money par QR Code et jeux autour de vos sorties."
        image="/og/essor.jpg"
      />

      {/* Scène WebGL 3D persistante (iPhone 17 Pro Max Bleu Intense) */}
      <Phone3DCanvas controllerRef={controllerRef} />

      {/* Portail avant fixe (z-20 > z-10) pour garantir le passage au premier plan sur Desktop & Mobile */}
      <div
        ref={setFrontHost}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 overflow-hidden"
      />

      {/* ════════════════════════════════════════════════════════════
          MOBILE (< 768px) — Ordre naturel :
          1) Titre en haut  2) Mockup 3D au milieu  3) Description en dessous
          (jamais de texte sous le téléphone, aucune carte derrière le texte)
          ════════════════════════════════════════════════════════════ */}
      {isMobile ? (
        <div
          ref={mobileTrackRef}
          style={{
            height: '350vh',
            position: 'relative',
            backgroundColor: mobileBgColor,
            transition: 'background-color 380ms ease',
          }}
        >
          <div
            style={{
              position: 'sticky',
              top: '64px',
              height: 'calc(100vh - 64px)',
              overflow: 'hidden',
              backgroundColor: mobileBgColor,
              transition: 'background-color 380ms ease',
            }}
          >
            {/* Fond & faisceaux de la carte d’accueil essor.bj pour la première vue mobile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
              style={{
                background: 'radial-gradient(85% 65% at 50% 42%, #1D2878 0%, #0B102E 54%, #050816 100%)',
                opacity: isStageChapter ? 1 : 0,
                transition: 'opacity 380ms ease',
              }}
            >
              <div className="flex justify-center h-full">
                <div
                  style={{
                    width: '170px',
                    height: '130%',
                    marginLeft: '-80px',
                    filter: 'blur(38px)',
                    background: 'linear-gradient(to top, rgba(129, 140, 248, 0.24), rgba(165, 180, 252, 0.12), transparent)',
                  }}
                />
                <div
                  style={{
                    width: '170px',
                    height: '130%',
                    marginRight: '-80px',
                    filter: 'blur(38px)',
                    background: 'linear-gradient(to top, rgba(251, 191, 36, 0.20), rgba(253, 230, 138, 0.10), transparent)',
                  }}
                />
              </div>
            </div>
            {/* 1) ZONE TITRE EN HAUT (partagée proprement par les 4 chapitres) */}
            <div
              className="relative z-20 px-5 text-center"
              style={{ height: '104px', paddingTop: '14px' }}
            >
              {mobileChapters.map((ch, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <div
                    key={ch.id}
                    style={{
                      position: 'absolute',
                      left: '20px',
                      right: '20px',
                      top: '14px',
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'translate3d(0, 0, 0)' : 'translate3d(0, -10px, 0)',
                      transition: 'opacity 260ms ease, transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: isActive ? 'auto' : 'none',
                    }}
                  >
                    <div className="inline-flex items-center justify-center gap-2 mb-1.5">
                      {ch.logo && (
                        <img
                          src={ch.logo}
                          alt=""
                          aria-hidden="true"
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '5px',
                            objectFit: 'cover',
                            border: '1px solid rgba(255, 255, 255, 0.28)',
                          }}
                        />
                      )}
                      <span
                        className="text-xs font-semibold"
                        style={{
                          color: ch.isDark ? '#FFD700' : '#191970',
                          letterSpacing: ch.isHero ? '0.06em' : '0.02em',
                          textTransform: 'none',
                        }}
                      >
                        <EssorRichText
                          text={ch.label}
                          showIcon={ch.isHero}
                          iconSize={11}
                          linkStyle={{
                            color: ch.isDark ? '#FFD700' : '#191970',
                            textDecoration: 'underline',
                            textUnderlineOffset: '3px',
                            textDecorationColor: 'rgba(255, 215, 0, 0.7)',
                          }}
                        />
                      </span>
                    </div>

                    {ch.isHero ? (
                      <h1
                        className="font-bold"
                        style={{
                          fontSize: '26px',
                          lineHeight: 1.1,
                          letterSpacing: '-0.025em',
                          color: '#FFFFFF',
                        }}
                      >
                        {ch.title}
                      </h1>
                    ) : (
                      <h2
                        className="font-bold"
                        style={{
                          fontSize: '24px',
                          lineHeight: 1.1,
                          letterSpacing: '-0.025em',
                          color: ch.isDark ? '#FFFFFF' : '#111111',
                        }}
                      >
                        {ch.title}
                      </h2>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 2) ZONE MOCKUP 3D AU MILIEU (position constante entre Titre et Description) */}
            {[0, 1, 2, 3].map((slotIdx) => (
              <div
                key={slotIdx}
                ref={setSlotRef(slotIdx)}
                className="pointer-events-none"
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '106px',
                  height: 'clamp(190px, 28vh, 228px)',
                }}
              >
                {activeChapter === slotIdx && (
                  <EssorDwellTheatre
                    chapter={slotIdx as 0 | 1 | 2 | 3}
                    active={dwellChapter === slotIdx}
                    isMobile
                    frontHost={frontHost}
                    getSlotRect={() => controllerRef.current.slots[slotIdx]?.getBoundingClientRect() ?? null}
                    onRequestScreen={handleRequestScreen}
                    onCaptionChange={setDwellCaption}
                  />
                )}
              </div>
            ))}

            {/* Légende pure sans badge sous le mockup après 3 s (style uniforme) */}
            <div
              className="pointer-events-none absolute left-0 right-0 z-20 px-4 text-center"
              style={{
                top: 'calc(106px + clamp(190px, 28vh, 228px) + 6px)',
                opacity: dwellCaption ? 1 : 0,
                transform: dwellCaption ? 'translate3d(0, 0, 0)' : 'translate3d(0, 8px, 0)',
                transition: 'opacity 340ms ease, transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              <span
                className="font-bold block"
                style={{
                  fontSize: '15.5px',
                  lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                  color: activeChapter === 0 || activeChapter === 3 ? '#FFD700' : '#191970',
                }}
              >
                {dwellCaption || ''}
              </span>
            </div>

            {/* 3) ZONE DESCRIPTION EN DESSOUS (stricte séparation sous le mockup, zéro carte) */}
            <div
              className="absolute left-0 right-0 z-20"
              style={{
                top: activeChapter === 3 ? 'clamp(334px, 43.5vh, 366px)' : 'clamp(358px, 48.5vh, 396px)',
                bottom: '106px',
              }}
            >
              {mobileChapters.map((ch, idx) => {
                const isActive = activeChapter === idx;
                return (
                  <div
                    key={ch.id}
                    className={`px-6 flex flex-col ${ch.isFinal ? 'justify-start pt-1' : 'justify-center'} text-center`}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      paddingBottom: ch.isFinal ? '72px' : undefined,
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'translate3d(0, 0, 0)' : 'translate3d(0, 12px, 0)',
                      transition: 'opacity 280ms ease, transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
                      pointerEvents: isActive ? 'auto' : 'none',
                    }}
                  >
                    <p
                      style={{
                        fontSize: '14.5px',
                        lineHeight: 1.55,
                        color: ch.isDark ? '#E2E8F0' : '#4B5563',
                        maxWidth: '34ch',
                        margin: '0 auto',
                      }}
                    >
                      <EssorRichText
                        text={ch.description}
                        linkStyle={{
                          color: ch.isDark ? '#FFD700' : '#191970',
                          fontWeight: 600,
                          textDecoration: 'underline',
                          textUnderlineOffset: '3px',
                        }}
                      />
                    </p>

                    {ch.isHero ? (
                      <button
                        type="button"
                        onClick={() => scrollToSection(1)}
                        className="mt-4 text-xs font-medium text-white mx-auto"
                        style={{ opacity: 0.72 }}
                      >
                        {ch.details}
                      </button>
                    ) : (
                      <p
                        className={`${ch.isFinal ? 'mt-2 pt-2' : 'mt-3 pt-2.5'} text-xs font-medium border-t mx-auto`}
                        style={{
                          borderColor: ch.isDark ? 'rgba(255, 255, 255, 0.16)' : '#E5E7EB',
                          color: ch.isDark ? '#E2E8F0' : '#191970',
                          maxWidth: '330px',
                          width: '100%',
                        }}
                      >
                        {ch.details}
                      </p>
                    )}

                    {ch.isFinal && (
                      <div
                        className="mt-3 px-1"
                        style={{
                          display: 'flex',
                          flexWrap: 'nowrap',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                        }}
                      >
                        <a
                          href="https://essor.bj"
                          target="_blank"
                          rel="noopener noreferrer"
                          onTouchStart={() => {
                            controllerRef.current.previewOutro = true;
                          }}
                          onTouchEnd={() => {
                            controllerRef.current.previewOutro = false;
                          }}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold shrink-0"
                          style={{
                            padding: '10px 14px',
                            whiteSpace: 'nowrap',
                            backgroundColor: '#FAFAFA',
                            color: '#191970',
                            boxShadow: '0 4px 16px rgba(5, 8, 22, 0.25)',
                          }}
                        >
                          Lancer sur essor.bj
                          <ExternalLink size={13} />
                        </a>

                        <Link
                          to={getRoute.laboratoire()}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold shrink-0"
                          style={{
                            padding: '10px 14px',
                            whiteSpace: 'nowrap',
                            border: '1px solid rgba(250, 250, 250, 0.42)',
                            color: '#FAFAFA',
                          }}
                        >
                          Autres innovations
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Barre de chapitres tactile mobile au-dessus de BottomNavigation */}
            <nav
              aria-label="Chapitres essor.bj mobile"
              className="absolute left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5"
              style={{ bottom: '84px' }}
            >
              {mobileChapters.map((ch, idx) => {
                const isCurrent = activeChapter === idx;
                const onDark = activeChapter === 0 || activeChapter === 3;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToSection(idx)}
                    aria-label={`Aller à ${ch.label}`}
                    className="p-1"
                  >
                    <span
                      className="block rounded-full transition-all duration-200"
                      style={{
                        width: isCurrent ? '18px' : '7px',
                        height: '7px',
                        backgroundColor: isCurrent
                          ? '#FFD700'
                          : onDark
                          ? 'rgba(255, 255, 255, 0.35)'
                          : 'rgba(25, 25, 112, 0.25)',
                      }}
                    />
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      ) : (
        /* ════════════════════════════════════════════════════════════
           DESKTOP (>= 768px) — Alternance gauche/droite fluide
           ════════════════════════════════════════════════════════════ */
        <>
          <nav
            aria-label="Chapitres essor.bj"
            className="hidden lg:flex fixed top-1/2 -translate-y-1/2 z-30 flex-col gap-3"
            style={{ right: '24px' }}
          >
            {['Ouverture', 'Bléhoun', 'Mobile Money', 'Jeux'].map((name, idx) => {
              const isCurrent = activeChapter === idx;
              const onDark = activeChapter === 0 || activeChapter === 3;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => scrollToSection(idx)}
                  aria-label={`Aller à ${name}`}
                  title={name}
                  className="group flex items-center justify-end gap-2 py-1"
                >
                  <span
                    className="block rounded-full transition-all duration-200"
                    style={{
                      width: isCurrent ? '10px' : '7px',
                      height: isCurrent ? '10px' : '7px',
                      backgroundColor: isCurrent
                        ? '#FFD700'
                        : onDark
                        ? 'rgba(255, 255, 255, 0.35)'
                        : 'rgba(25, 25, 112, 0.28)',
                    }}
                  />
                </button>
              );
            })}
          </nav>

          <div className="relative" style={{ backgroundColor: '#050816' }}>
            <style>{`
              .essor-s1 {
                position: relative;
                overflow: hidden;
                background: radial-gradient(85% 65% at 50% 42%, #1D2878 0%, #0B102E 54%, #050816 100%);
                min-height: calc(100vh - 64px);
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: space-between;
                padding: 36px 40px 28px;
              }
              .essor-s1-slot {
                position: relative;
                width: 100%;
                max-width: 320px;
                height: clamp(270px, 46vh, 450px);
                margin: 14px auto;
              }
              .essor-split-section {
                min-height: 94vh;
                display: flex;
                align-items: center;
                padding: 80px 48px;
              }
              .essor-split-grid {
                width: 100%;
                max-width: 1160px;
                margin: 0 auto;
                display: grid;
                grid-template-columns: 1fr 1fr;
                align-items: center;
                gap: 56px;
              }
              .essor-split-slot-wrap {
                order: 1;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
              }
              .essor-split-slot {
                position: relative;
                width: 100%;
                max-width: 320px;
                height: clamp(320px, 52vh, 470px);
              }
              .essor-split-copy {
                order: 2;
                position: relative;
                z-index: 20;
                max-width: 500px;
                margin: 0;
                text-align: left;
              }
              .essor-split-grid.is-phone-right .essor-split-slot-wrap {
                order: 2;
              }
              .essor-split-grid.is-phone-right .essor-split-copy {
                order: 1;
                justify-self: end;
              }
            `}</style>

            <section ref={setSectionRef(0)} className="essor-s1">
              {/* Faisceaux scéniques identiques à la carte d’accueil essor.bj */}
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0 flex justify-center">
                <div
                  style={{
                    width: 'clamp(180px, 22vw, 280px)',
                    height: '135%',
                    marginLeft: '-112px',
                    filter: 'blur(38px)',
                    background: 'linear-gradient(to top, rgba(129, 140, 248, 0.24), rgba(165, 180, 252, 0.12), transparent)',
                  }}
                />
                <div
                  style={{
                    width: 'clamp(180px, 22vw, 280px)',
                    height: '135%',
                    marginRight: '-112px',
                    filter: 'blur(38px)',
                    background: 'linear-gradient(to top, rgba(251, 191, 36, 0.20), rgba(253, 230, 138, 0.10), transparent)',
                  }}
                />
              </div>
              <div className="relative z-20 text-center" style={{ maxWidth: '720px', margin: '0 auto' }}>
                <div className="inline-flex items-center justify-center gap-2.5 mb-3">
                  <img
                    src="/projects/essor-logo.png"
                    alt=""
                    aria-hidden="true"
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '6px',
                      objectFit: 'cover',
                      border: '1px solid rgba(255, 255, 255, 0.28)',
                    }}
                  />
                  <span
                    className="text-xs font-bold"
                    style={{ letterSpacing: '0.08em', color: '#FFD700', textTransform: 'none' }}
                  >
                    <EssorRichText
                      text="essor.bj par MIDEESSI"
                      showIcon
                      iconSize={12}
                      linkStyle={{
                        color: '#FFD700',
                        textDecoration: 'underline',
                        textUnderlineOffset: '4px',
                        textDecorationColor: 'rgba(255, 215, 0, 0.7)',
                      }}
                    />
                  </span>
                </div>

                <h1
                  className="font-bold text-white"
                  style={{
                    fontSize: 'clamp(32px, 5vw, 56px)',
                    lineHeight: 1.06,
                    letterSpacing: '-0.035em',
                  }}
                >
                  Une expérience événementielle.
                </h1>

                <p
                  style={{
                    margin: '12px auto 0',
                    fontSize: 'clamp(15px, 1.6vw, 18px)',
                    lineHeight: 1.6,
                    maxWidth: '560px',
                    color: '#E2E8F0',
                  }}
                >
                  <EssorRichText
                    text="Avec essor.bj, créez votre événement simplement, vendez vos billets et gagnez de l’argent avec votre événement grâce aux jeux autour."
                    linkStyle={{
                      color: '#FFD700',
                      fontWeight: 600,
                      textDecoration: 'underline',
                      textUnderlineOffset: '3px',
                    }}
                  />
                </p>
              </div>

              <div ref={setSlotRef(0)} className="essor-s1-slot">
                {activeChapter === 0 && (
                  <EssorDwellTheatre
                    chapter={0}
                    active={dwellChapter === 0}
                    isMobile={false}
                    frontHost={frontHost}
                    getSlotRect={() => controllerRef.current.slots[0]?.getBoundingClientRect() ?? null}
                    onRequestScreen={handleRequestScreen}
                    onCaptionChange={setDwellCaption}
                  />
                )}
              </div>

              <div className="relative z-20 flex flex-col items-center justify-center" style={{ minHeight: '34px' }}>
                {dwellChapter === 0 && dwellCaption ? (
                  <span
                    className="font-bold text-center"
                    style={{
                      fontSize: 'clamp(18px, 2vw, 24px)',
                      letterSpacing: '-0.02em',
                      color: '#FFD700',
                    }}
                  >
                    {dwellCaption}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => scrollToSection(1)}
                    className="text-xs font-medium text-white transition-opacity"
                    style={{ opacity: 0.72 }}
                  >
                    Défilez pour découvrir ↓
                  </button>
                )}
              </div>
            </section>

            {CHAPTERS.map((chapter, idx) => {
              const sectionIndex = idx + 1;
              const isFinalDark = sectionIndex === 3;
              const bgStyle = isFinalDark
                ? {
                    background:
                      'radial-gradient(85% 65% at 28% 50%, #242C8C 0%, #191970 50%, #0D1242 100%)',
                    color: '#FAFAFA',
                  }
                : {
                    backgroundColor: sectionIndex === 2 ? '#F5F5F7' : '#FAFAFA',
                    color: '#111111',
                  };

              return (
                <section
                  key={chapter.id}
                  ref={setSectionRef(sectionIndex)}
                  style={bgStyle}
                  className="essor-split-section"
                >
                  <div className={`essor-split-grid ${chapter.phoneSideDesktop === 'right' ? 'is-phone-right' : ''}`}>
                    <div className="essor-split-slot-wrap">
                      <div ref={setSlotRef(sectionIndex)} className="essor-split-slot">
                        {activeChapter === sectionIndex && (
                          <EssorDwellTheatre
                            chapter={sectionIndex as 1 | 2 | 3}
                            active={dwellChapter === sectionIndex}
                            isMobile={false}
                            frontHost={frontHost}
                            getSlotRect={() =>
                              controllerRef.current.slots[sectionIndex]?.getBoundingClientRect() ?? null
                            }
                            onRequestScreen={handleRequestScreen}
                            onCaptionChange={setDwellCaption}
                          />
                        )}
                      </div>

                      {!isFinalDark && (
                        <div
                          className="relative z-20 mt-4 text-center"
                          style={{
                            minHeight: '30px',
                            opacity: dwellChapter === sectionIndex && dwellCaption ? 1 : 0,
                            transform:
                              dwellChapter === sectionIndex && dwellCaption
                                ? 'translate3d(0, 0, 0)'
                                : 'translate3d(0, 8px, 0)',
                            transition: 'opacity 360ms ease, transform 400ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        >
                          <span
                            className="font-bold"
                            style={{
                              fontSize: 'clamp(17px, 1.8vw, 22px)',
                              letterSpacing: '-0.02em',
                              color: '#191970',
                            }}
                          >
                            {dwellChapter === sectionIndex && dwellCaption ? dwellCaption : ''}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="essor-split-copy">
                      <p
                        className="text-sm font-semibold mb-3"
                        style={{ color: isFinalDark ? '#FFD700' : '#191970' }}
                      >
                        {chapter.label}
                      </p>

                      <h2
                        className="font-bold"
                        style={{
                          fontSize: 'clamp(28px, 4vw, 48px)',
                          lineHeight: 1.08,
                          letterSpacing: '-0.03em',
                          color: isFinalDark ? '#FFFFFF' : '#111111',
                        }}
                      >
                        {chapter.title}
                      </h2>

                      <p
                        className="mt-4"
                        style={{
                          fontSize: 'clamp(16px, 1.45vw, 18px)',
                          lineHeight: 1.65,
                          color: isFinalDark ? '#CBD5E1' : '#4B5563',
                        }}
                      >
                        {chapter.description}
                      </p>

                      <p
                        className="mt-6 pt-4 text-sm font-medium border-t"
                        style={{
                          borderColor: isFinalDark ? 'rgba(255, 255, 255, 0.16)' : '#E5E7EB',
                          color: isFinalDark ? '#E2E8F0' : '#191970',
                        }}
                      >
                        {chapter.details}
                      </p>

                      {isFinalDark && (
                        <div
                          className="flex items-center gap-3"
                          style={{ marginTop: '28px', flexWrap: 'nowrap' }}
                        >
                          <a
                            href="https://essor.bj"
                            target="_blank"
                            rel="noopener noreferrer"
                            onMouseEnter={() => {
                              controllerRef.current.previewOutro = true;
                            }}
                            onMouseLeave={() => {
                              controllerRef.current.previewOutro = false;
                            }}
                            onFocus={() => {
                              controllerRef.current.previewOutro = true;
                            }}
                            onBlur={() => {
                              controllerRef.current.previewOutro = false;
                            }}
                            className="inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-px"
                            style={{
                              backgroundColor: '#FAFAFA',
                              color: '#191970',
                              boxShadow: '0 4px 18px rgba(5, 8, 22, 0.25)',
                            }}
                          >
                            Lancer sur essor.bj
                            <ExternalLink size={15} />
                          </a>

                          <Link
                            to={getRoute.laboratoire()}
                            className="inline-flex items-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                            style={{
                              border: '1px solid rgba(250, 250, 250, 0.42)',
                              color: '#FAFAFA',
                            }}
                          >
                            Autres innovations
                            <ArrowRight size={15} />
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
