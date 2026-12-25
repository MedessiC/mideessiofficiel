import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Minus } from 'lucide-react';
import SEO from '../components/SEO';
import { AccesPrototypeScreen } from '../components/acces/AccesLaptopMockups';
import { getRoute } from '../utils/routes';
import { trackAccesViewContent, trackAccesWhatsAppContact } from '../utils/metaPixel';
import {
  ACCES_HERO_ORDER,
  ACCES_HERO_STARTING_PRICE,
  ACCES_PACKS,
  ACCES_WHATSAPP_DISPLAY,
  buildWhatsAppAccesUrl,
} from '../data/accesOffer';

const JOURNEY_STEPS = [
  {
    num: '01',
    tab: '01 · Contrat',
    title: 'Lecture et acceptation du contrat MIDEESSI ACCÈS',
    clientAction: 'Vous choisissez votre type de site (ou un projet spécifique) ainsi que vos options, puis lisez les 7 articles du contrat sur page claire avant de valider.',
    mideessiAction: 'Le périmètre, les fonctionnalités demandées, la clause de variation tarifaire et la protection APDP sont formalisés sans zone d’ombre.',
    deliverable: 'Conditions contractuelles validées',
    timing: '2 min',
  },
  {
    num: '02',
    tab: '02 · Connexion',
    title: 'Création rapide de votre espace client sécurisé',
    clientAction: 'Vous vous connectez en 1 clic avec Google ou par email afin de sécuriser vos documents et retrouver votre suivi à tout moment.',
    mideessiAction: 'Votre espace privé isole vos données et sauvegarde automatiquement votre dossier pour ne rien perdre en 4G.',
    deliverable: 'Espace client personnel sécurisé',
    timing: '15 sec',
  },
  {
    num: '03',
    tab: '03 · Dossier & Pièce',
    title: 'Informations projet, pièce filigranée et signature',
    clientAction: 'Vous précisez votre activité et vos fonctionnalités, déposez votre pièce (filigrane automatique MIDEESSI), cochez les consentements et signez.',
    mideessiAction: 'Notre serveur enregistre votre signature horodatée (empreinte SHA-256) et vous génère une référence unique MA-2026.',
    deliverable: 'Contrat signé imprimable + Réf. MA-2026',
    timing: '3 min',
  },
  {
    num: '04',
    tab: '04 · Validation & 1er Versement',
    title: 'Confirmation du tarif final et lancement atelier',
    clientAction: 'Nous confirmons par écrit le montant définitif selon vos fonctionnalités, puis vous réglez le 1er versement (Mobile Money ou virement).',
    mideessiAction: 'Dès confirmation du règlement et vérification de la pièce, le reçu officiel #1 est émis et la conception démarre.',
    deliverable: 'Montant définitif confirmé + Reçu #1',
    timing: 'Démarrage immédiat',
  },
  {
    num: '05',
    tab: '05 · Aperçu & En ligne',
    title: 'Validation de la maquette puis mise en ligne publique',
    clientAction: 'Vous vérifiez votre site sur le lien privé d’aperçu (2 séries d’ajustements incluses sous 5 jours ouvrés).',
    mideessiAction: 'Dès votre validation, le site passe en ligne sur votre nom de domaine et commence immédiatement à travailler pour votre activité.',
    deliverable: 'Site en ligne actif sur votre domaine',
    timing: '3 à 30 jours ouvrés',
  },
  {
    num: '06',
    tab: '06 · Solde & Transfert',
    title: 'Mensualités restantes et propriété définitive',
    clientAction: 'Vous réglez les 2 mensualités restantes tous les 30 jours pendant que votre site reçoit déjà vos clients.',
    mideessiAction: 'Sous 5 jours ouvrés après la dernière tranche : remise complète du code source, de l’hébergement et du domaine + purge APDP de la pièce sous 6 mois.',
    deliverable: 'Quitus de solde + accès administrateur complets',
    timing: 'À l’échéance finale',
  },
];

const FAQS = [
  {
    q: 'Les prix affichés peuvent-ils changer selon mes fonctionnalités ?',
    a: 'Oui. Les montants affichés sont des tarifs de base correspondant au périmètre standard de chaque type de site. Si vous demandez des fonctionnalités spécifiques (réservation en ligne, espace membres, multilingue, intégration API, marketplace, portail immobilier ou scolaire…), MIDEESSI vous confirme par écrit le montant final ajusté avant tout premier versement. Rien ne démarre ni n’est payé sans votre accord.',
  },
  {
    q: 'À quel moment mon site est-il réellement accessible à mes clients ?',
    a: 'Dès la validation de votre aperçu privé, votre site passe en ligne sur votre nom de domaine. Vous l’utilisez immédiatement pour recevoir vos clients pendant que vous réglez les mensualités suivantes.',
  },
  {
    q: 'Pourquoi demander une pièce d’identité et un contrat écrit ?',
    a: 'Le contrat MIDEESSI TECH S.A.R.L. sécurise les deux parties (périmètre, délai, paiement fractionné en 3 tranches à tarif forfaitaire ferme, encadré par contrat écrit MIDEESSI ACCÈS). Votre photo (JPG, PNG ou WebP) est automatiquement marquée d’un filigrane « Usage exclusif MIDEESSI ACCÈS », stockée dans un coffre privé et supprimée définitivement au plus tard 6 mois après le règlement final (Loi APDP Bénin).',
  },
  {
    q: 'Et si je n’ai pas encore mes textes ni ma pièce sur moi aujourd’hui ?',
    a: 'Vous pouvez quand même valider votre contrat et créer votre dossier : une option permet d’enregistrer votre demande en attente et de déposer votre pièce plus tard depuis votre espace ou sur WhatsApp. Pour les textes, un bref échange vocal de 15 minutes suffit.',
  },
  {
    q: 'Qui est propriétaire du site et du nom de domaine ?',
    a: 'Pendant l’échelonnement, MIDEESSI conserve la réserve de propriété technique (hébergement, code source et transfert du domaine). Sous 5 jours ouvrés après le dernier versement, 100 % des accès vous sont transférés définitivement.',
  },
];

export default function AccesPage() {
  // État 1 : Hero animé
  const [heroIndex, setHeroIndex] = useState(0);
  const [wordKey, setWordKey] = useState(0);
  const [stageWidth, setStageWidth] = useState<number>(920);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  // État 2 : Parcours 6 étapes + FAQ
  const [journeyIdx, setJourneyIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const viewTrackedRef = useRef(false);
  const swipeRef = useRef<{ active: boolean; startX: number; startY: number; dx: number; horizontal: boolean | null; moved: boolean }>({
    active: false,
    startX: 0,
    startY: 0,
    dx: 0,
    horizontal: null,
    moved: false,
  });

  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    trackAccesViewContent({
      packSlug: 'mideessi-acces',
      packName: 'MIDEESSI ACCES',
      value: 125000,
    });
  }, []);

  useEffect(() => {
    const updateWidth = () => {
      if (stageRef.current) {
        setStageWidth(stageRef.current.clientWidth || window.innerWidth);
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  // Rotation automatique du Hero uniquement (ne touche JAMAIS la section 2)
  useEffect(() => {
    if (isDragging) return;
    const id = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % ACCES_HERO_ORDER.length);
      setWordKey((k) => k + 1);
    }, 3600);
    return () => window.clearInterval(id);
  }, [isDragging]);

  const goHero = (nextIdx: number) => {
    const n = ACCES_HERO_ORDER.length;
    const normalized = ((nextIdx % n) + n) % n;
    if (normalized === heroIndex) return;
    setHeroIndex(normalized);
    setWordKey((k) => k + 1);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!swipeRef.current.active) return;
      const dx = e.clientX - swipeRef.current.startX;
      const dy = e.clientY - swipeRef.current.startY;
      if (swipeRef.current.horizontal === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
        swipeRef.current.horizontal = Math.abs(dx) >= Math.abs(dy);
      }
      if (swipeRef.current.horizontal) {
        swipeRef.current.dx = dx;
        if (Math.abs(dx) > 10) swipeRef.current.moved = true;
        setDragOffset(Math.max(-72, Math.min(72, dx * 0.45)));
      }
    };

    const onUp = () => {
      if (!swipeRef.current.active) return;
      const dx = swipeRef.current.dx;
      const isHoriz = swipeRef.current.horizontal;
      swipeRef.current.active = false;
      swipeRef.current.horizontal = null;
      setIsDragging(false);
      setDragOffset(0);

      if (isHoriz && dx <= -36) {
        setHeroIndex((prev) => (prev + 1) % ACCES_HERO_ORDER.length);
        setWordKey((k) => k + 1);
      } else if (isHoriz && dx >= 36) {
        setHeroIndex((prev) => (prev - 1 + ACCES_HERO_ORDER.length) % ACCES_HERO_ORDER.length);
        setWordKey((k) => k + 1);
      }
      window.setTimeout(() => {
        swipeRef.current.moved = false;
      }, 60);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button && e.button !== 0) return;
    swipeRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      horizontal: null,
      moved: false,
    };
    setIsDragging(true);
  };

  const heroPack = ACCES_PACKS[ACCES_HERO_ORDER[heroIndex]];
  const currentJourney = JOURNEY_STEPS[journeyIdx];

  const isCompact = stageWidth < 640;
  const laptopWidth = isCompact
    ? Math.min(270, Math.max(215, Math.round(stageWidth * 0.68)))
    : Math.min(460, Math.round(stageWidth * 0.5));
  const lidPadding = isCompact ? 12 : 16;
  const screenScale = (laptopWidth - lidPadding - 3) / 860;
  const stageHeight = Math.round((laptopWidth * 538) / 860) + (isCompact ? 54 : 70);

  const getSlotClass = (idx: number) => {
    const n = ACCES_HERO_ORDER.length;
    const diff = (idx - heroIndex + n) % n;
    if (diff === 0) return 'acces-slot-center';
    if (diff === 1) return 'acces-slot-right';
    if (diff === n - 1) return 'acces-slot-left';
    return 'acces-slot-back';
  };

  const contractHrefHero = getRoute.accesContrat();
  const tarifsHref = getRoute.solutionSiteweb();
  const whatsappHref = buildWhatsAppAccesUrl(
    `Bonjour MIDEESSI, je suis intéressé par l'offre ACCÈS (${heroPack.name}). Pouvez-vous m'accompagner ?`,
  );

  return (
    <div style={{ backgroundColor: '#050507', color: '#FAFAFA' }} className="min-h-screen pt-14 sm:pt-16">
      <SEO
        title="Offre MIDEESSI ACCÈS — Votre site web professionnel dès 50 000 FCFA"
        description="Obtenez votre site vitrine, portfolio, boutique e-commerce, application web ou projet spécifique dès 50 000 FCFA au démarrage, avec tarif ajusté selon vos fonctionnalités."
      />

      <style>{`
        @keyframes accesWordIn {
          0% { opacity: 0; transform: translateY(14px); filter: blur(4px); }
          100% { opacity: 1; transform: translateY(0); filter: blur(0); }
        }
        .acces-word-enter {
          display: inline-block;
          animation: accesWordIn 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .acces-laptop-slot {
          position: absolute;
          left: 50%;
          top: 50%;
          transition: transform 760ms cubic-bezier(0.22, 1, 0.36, 1),
                      opacity 760ms cubic-bezier(0.22, 1, 0.36, 1),
                      filter 760ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform, opacity, filter;
        }
        .acces-slot-center {
          z-index: 30;
          opacity: 1;
          filter: blur(0px);
          transform: translate(-50%, -50%) scale(1);
          cursor: default;
        }
        .acces-slot-left {
          z-index: 15;
          opacity: 0.44;
          filter: blur(3.2px);
          transform: translate(-114%, -49%) scale(0.76);
          cursor: pointer;
        }
        .acces-slot-left:hover { opacity: 0.72; filter: blur(1.6px); }
        .acces-slot-right {
          z-index: 15;
          opacity: 0.44;
          filter: blur(3.2px);
          transform: translate(14%, -49%) scale(0.76);
          cursor: pointer;
        }
        .acces-slot-right:hover { opacity: 0.72; filter: blur(1.6px); }
        .acces-slot-back {
          z-index: 5;
          opacity: 0;
          filter: blur(5px);
          transform: translate(-50%, -48%) scale(0.6);
          pointer-events: none;
        }
        @media (max-width: 639px) {
          .acces-slot-left { transform: translate(-98%, -49%) scale(0.7); opacity: 0.36; }
          .acces-slot-right { transform: translate(-2%, -49%) scale(0.7); opacity: 0.36; }
        }
        .acces-cta-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: center;
          gap: 12px;
          width: 100%;
        }
        .acces-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background-color: #FAFAFA;
          color: #09090B;
          border-radius: 9999px;
          padding: 13px 26px;
          font-size: 14px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          transition: background-color 180ms ease, transform 140ms ease, box-shadow 180ms ease;
        }
        .acces-btn-primary:hover {
          background-color: #FFFFFF;
          transform: translateY(-1px);
          box-shadow: 0 8px 24px rgba(255, 255, 255, 0.16);
        }
        .acces-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background-color: rgba(255, 255, 255, 0.06);
          color: #FAFAFA;
          border: 1px solid rgba(255, 255, 255, 0.22);
          border-radius: 9999px;
          padding: 12px 22px;
          font-size: 14px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          transition: border-color 180ms ease, background-color 180ms ease;
        }
        .acces-btn-secondary:hover {
          border-color: rgba(255, 255, 255, 0.55);
          background-color: rgba(255, 255, 255, 0.12);
        }
        @media (max-width: 639px) {
          .acces-cta-row { gap: 8px; }
          .acces-btn-primary,
          .acces-btn-secondary {
            flex: 1 1 0;
            min-width: 0;
            padding: 11px 12px;
            font-size: 12.5px;
            min-height: 42px;
          }
        }
      `}</style>

      {/* ════════════════════════════════════════════════════════════════
          BANDE 1 : HERO BANDE NOIRE + 3 MACBOOKS TACTILES (SOBRE)
      ════════════════════════════════════════════════════════════════ */}
      <section
        style={{
          background: 'radial-gradient(90% 70% at 50% 62%, #14141A 0%, #09090C 55%, #040406 100%)',
        }}
        className="pt-7 sm:pt-10 pb-8 sm:pb-12 relative overflow-hidden"
      >
        <div className="max-w-5xl mx-auto px-5 sm:px-10 text-center space-y-3.5 relative z-10">
          <div className="inline-flex flex-col items-center">
            <span className="text-xs uppercase font-medium tracking-[0.26em] text-white/70">
              Offre ACCÈS
            </span>
            <div className="mt-2 h-[1.5px] w-5 bg-[#FFD700]/75" />
          </div>

          <h1
            className="font-bold mx-auto text-white"
            style={{
              fontSize: 'clamp(28px, 4.8vw, 50px)',
              lineHeight: 1.07,
              letterSpacing: '-0.035em',
              maxWidth: '820px',
            }}
          >
            <span>Obtenez votre site web de </span>
            <span
              key={wordKey}
              className="acces-word-enter"
              style={{
                color: '#F4F4F5',
                textDecoration: 'underline',
                textDecorationColor: 'rgba(255, 215, 0, 0.55)',
                textUnderlineOffset: '6px',
                textDecorationThickness: '2px',
              }}
            >
              {heroPack.heroWord}
            </span>
            <br />
            <span>à partir de {ACCES_HERO_STARTING_PRICE}.</span>
          </h1>

          <p className="text-sm sm:text-base mx-auto leading-relaxed text-[#A1A1AA] max-w-[580px]">
            {heroPack.subtitle}
          </p>

          {/* 2 CTA sur une seule ligne même sur mobile */}
          <div className="pt-1.5 acces-cta-row max-w-md mx-auto">
            <Link to={contractHrefHero} className="acces-btn-primary">
              Commander
            </Link>
            <Link to={tarifsHref} className="acces-btn-secondary">
              Voir les tarifs
            </Link>
          </div>
          <div className="pt-1">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAccesWhatsAppContact({
                  source: 'acces_page_hero',
                  packSlug: heroPack.slug,
                  packName: heroPack.name,
                  value: heroPack.totalPrice,
                })
              }
              className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white underline underline-offset-4 transition-colors"
            >
              Ou démarrer directement sur WhatsApp ({ACCES_WHATSAPP_DISPLAY})
            </a>
          </div>
        </div>

        {/* Scène tactile des 3 MacBooks (1 net + 2 floutés derrière) */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          style={{
            height: `${stageHeight}px`,
            touchAction: 'pan-y',
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
          className="relative w-full overflow-hidden select-none mt-6 sm:mt-8"
          aria-label="Aperçu interactif des types de sites MIDEESSI ACCÈS"
        >
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '52%',
              transform: 'translate(-50%, -50%)',
              width: '82%',
              maxWidth: '720px',
              height: '240px',
              background:
                'radial-gradient(ellipse at center, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 48%, rgba(0,0,0,0) 76%)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translateX(${dragOffset.toFixed(1)}px)`,
              transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {ACCES_HERO_ORDER.map((slug, idx) => (
              <div
                key={slug}
                onClick={() => {
                  if (swipeRef.current.moved || idx === heroIndex) return;
                  goHero(idx);
                }}
                className={`acces-laptop-slot ${getSlotClass(idx)}`}
                style={{ width: `${laptopWidth}px` }}
              >
                <div
                  style={{
                    background: '#141418',
                    borderRadius: isCompact ? '10px 10px 3px 3px' : '14px 14px 4px 4px',
                    padding: isCompact ? '6px' : '8px',
                    border: '1.5px solid rgba(255,255,255,0.22)',
                    boxShadow: '0 28px 72px rgba(0,0,0,0.88), 0 0 0 1px rgba(255,255,255,0.06)',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: isCompact ? '28px' : '44px',
                      height: isCompact ? '5px' : '7px',
                      background: '#141418',
                      borderRadius: '0 0 6px 6px',
                      zIndex: 10,
                    }}
                  />
                  <div
                    style={{
                      background: '#FFFFFF',
                      borderRadius: '6px',
                      overflow: 'hidden',
                      aspectRatio: '860 / 538',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        width: '860px',
                        height: '538px',
                        transformOrigin: 'top left',
                        transform: `scale(${screenScale.toFixed(4)})`,
                        pointerEvents: 'none',
                        overflow: 'hidden',
                      }}
                    >
                      <AccesPrototypeScreen slug={slug} />
                    </div>
                  </div>
                </div>
                <div
                  style={{
                    height: isCompact ? '8px' : '11px',
                    width: '110%',
                    marginLeft: '-5%',
                    background: 'linear-gradient(180deg, #A1A1AA 0%, #52525B 55%, #18181B 100%)',
                    borderRadius: '2px 2px 10px 10px',
                    position: 'relative',
                    boxShadow: '0 12px 28px rgba(0,0,0,0.85)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: isCompact ? '34px' : '56px',
                      height: isCompact ? '2.5px' : '3.5px',
                      background: '#E4E4E7',
                      borderRadius: '0 0 4px 4px',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Contrôles discrets sous le carrousel (zéro badge) */}
        <div className="max-w-3xl mx-auto px-4 mt-4 flex items-center justify-center gap-4 relative z-10">
          <button
            type="button"
            onClick={() => goHero(heroIndex - 1)}
            aria-label="Modèle précédent"
            className="text-white/60 hover:text-white transition-colors p-1"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex flex-nowrap items-center gap-4 sm:gap-6 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {ACCES_HERO_ORDER.map((slug, idx) => {
              const p = ACCES_PACKS[slug];
              const active = idx === heroIndex;
              return (
                <button
                  key={slug}
                  type="button"
                  onClick={() => goHero(idx)}
                  className="whitespace-nowrap pb-1 text-xs font-medium transition-colors border-b"
                  style={{
                    color: active ? '#FAFAFA' : '#71717A',
                    borderColor: active ? '#FAFAFA' : 'transparent',
                  }}
                >
                  {p.pillLabel}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => goHero(heroIndex + 1)}
            aria-label="Modèle suivant"
            className="text-white/60 hover:text-white transition-colors p-1"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <div className="h-4 bg-black border-y border-white/10" />

      {/* ════════════════════════════════════════════════════════════════
          BANDE 2 : PARCOURS CLIENT COMPLET EN 6 ÉTAPES (MONOCHROME SOBRE)
      ════════════════════════════════════════════════════════════════ */}
      <section style={{ backgroundColor: '#0B0B0F' }} className="py-12 sm:py-16 px-5 sm:px-10">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A1A1AA]">
              Parcours complet
            </div>
            <h2
              className="font-bold text-white"
              style={{ fontSize: 'clamp(24px, 3.6vw, 36px)', lineHeight: 1.1, letterSpacing: '-0.02em' }}
            >
              Du clic « Commander » jusqu’à la propriété complète
            </h2>
            <p className="text-sm sm:text-base text-[#A1A1AA]">
              Cliquez sur chaque étape pour voir exactement comment votre dossier avance en toute sécurité.
            </p>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-1 border-b border-white/12 text-xs [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {JOURNEY_STEPS.map((step, idx) => {
              const active = idx === journeyIdx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setJourneyIdx(idx)}
                  className="whitespace-nowrap pb-2 font-medium border-b-2 -mb-[5px] transition-colors"
                  style={{
                    color: active ? '#FAFAFA' : '#A1A1AA',
                    borderColor: active ? '#FAFAFA' : 'transparent',
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {step.tab}
                </button>
              );
            })}
          </div>

          <div className="pt-4 space-y-5 text-left">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">
                  Étape {currentJourney.num} sur 06 · {currentJourney.timing}
                </span>
                <h3 className="font-bold text-lg sm:text-xl text-white mt-0.5">
                  {currentJourney.title}
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-white/10">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-white">Ce que vous faites</div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#D4D4D8]">{currentJourney.clientAction}</p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#A1A1AA]">Ce que fait MIDEESSI</div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#D4D4D8]">{currentJourney.mideessiAction}</p>
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">Ce que vous recevez</div>
                <p className="text-xs sm:text-sm leading-relaxed text-white font-medium">{currentJourney.deliverable}</p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => setJourneyIdx((journeyIdx - 1 + JOURNEY_STEPS.length) % JOURNEY_STEPS.length)}
                className="px-4 py-2 rounded-full font-semibold bg-white/6 text-[#D4D4D8] border border-white/12 hover:border-white/35"
              >
                Étape précédente
              </button>
              <button
                type="button"
                onClick={() => setJourneyIdx((journeyIdx + 1) % JOURNEY_STEPS.length)}
                className="px-4 py-2 rounded-full font-semibold bg-[#FAFAFA] text-[#09090B]"
              >
                Étape suivante
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="h-4 bg-black border-y border-white/10" />

      {/* ════════════════════════════════════════════════════════════════
          BANDE 5 : FAQ ACCORDÉON
      ════════════════════════════════════════════════════════════════ */}
      <section style={{ backgroundColor: '#09090C' }} className="py-12 sm:py-16 px-5 sm:px-10">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2
              className="font-bold text-white"
              style={{ fontSize: 'clamp(22px, 3.2vw, 32px)', lineHeight: 1.15, letterSpacing: '-0.02em' }}
            >
              Questions essentielles avant de signer
            </h2>
            <p className="text-xs sm:text-sm text-[#A1A1AA]">
              Transparence totale sur la tarification, le contrat, vos données et la livraison.
            </p>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/10">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q} className="py-4 text-left">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 text-sm sm:text-base font-semibold text-white text-left"
                  >
                    <span>{faq.q}</span>
                    {open ? (
                      <Minus className="w-4 h-4 shrink-0 text-white/75" />
                    ) : (
                      <Plus className="w-4 h-4 shrink-0 text-white/75" />
                    )}
                  </button>
                  {open && (
                    <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <div className="h-4 bg-black border-y border-white/10" />

      {/* ════════════════════════════════════════════════════════════════
          BANDE 6 : PASSAGE AU CONTRAT OFFICIEL (PAGE BLANCHE)
      ════════════════════════════════════════════════════════════════ */}
      <section style={{ backgroundColor: '#060608' }} className="py-14 sm:py-20 px-5 sm:px-10">
        <div className="max-w-2xl mx-auto text-center space-y-5">
          <div className="inline-flex flex-col items-center">
            <span className="text-xs uppercase tracking-[0.2em] text-[#A1A1AA] font-semibold">
              Offre ACCÈS · À partir de {ACCES_HERO_STARTING_PRICE}
            </span>
          </div>
          <h2
            className="font-bold text-white"
            style={{ fontSize: 'clamp(26px, 4vw, 40px)', lineHeight: 1.08, letterSpacing: '-0.03em' }}
          >
            Prêt à lire le contrat et commander votre site ?
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1AA] max-w-lg mx-auto">
            Aucun montant n’est débité avant validation écrite du tarif final et de votre dossier. Besoin d’aide en direct ? Notre équipe répond sur {ACCES_WHATSAPP_DISPLAY}.
          </p>

          <div className="pt-2 acces-cta-row max-w-md mx-auto">
            <Link to={contractHrefHero} className="acces-btn-primary">
              Commander
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAccesWhatsAppContact({
                  source: 'acces_page_bottom',
                  packSlug: heroPack.slug,
                  packName: heroPack.name,
                  value: heroPack.totalPrice,
                })
              }
              className="acces-btn-secondary"
            >
              WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
