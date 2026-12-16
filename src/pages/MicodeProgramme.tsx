import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowLeft, Check } from 'lucide-react';
import SEO from '../components/SEO';
import { ROUTES } from '../utils/routes';

interface WeekPoint {
  code: string;
  title: string;
  desc: string;
}

interface ProgrammeChapter {
  id: string;
  badge: string;
  bigNum: string;
  subLabel: string;
  shortTitle: string;
  tagRight: string;
  headerBg: string;
  headerText: string;
  sheetBg: string;
  sheetBackBg: string;
  sectionBg: string;
  accentColor: string;
  hours: string;
  title: string;
  lead: string;
  liveDays: number[];
  points: WeekPoint[];
  deliverable: string;
}

const CHAPTERS: ProgrammeChapter[] = [
  {
    id: 'mois-1',
    badge: 'MOIS 1',
    bigNum: '01',
    subLabel: 'Semaines 1 à 4',
    shortTitle: 'Les bases du web',
    tagRight: '2× / sem. · 3 h',
    headerBg: '#191970',
    headerText: '#FFFFFF',
    sheetBg: '#FCFBF8',
    sheetBackBg: '#F4F0E7',
    sectionBg: '#FFFFFF',
    accentColor: '#A86E1A',
    hours: '24 h de cours · 8 séances de 3 h',
    title: 'Les bases du web et de l’interface',
    lead: 'Comprendre réellement comment Internet, un serveur et une interface fonctionnent avant d’accélérer avec l’IA.',
    liveDays: [2, 5, 9, 12, 16, 19, 23, 26],
    points: [
      {
        code: 'S1',
        title: 'Internet & serveurs',
        desc: 'Fonctionnement d’Internet, DNS, client / serveur, HTTP/HTTPS, hébergement, frontend vs backend.',
      },
      {
        code: 'S2',
        title: 'Penser une interface web',
        desc: 'Structure d’une page, hiérarchie visuelle, lisibilité, espacements, mobile-first et croquis d’écran.',
      },
      {
        code: 'S3',
        title: 'HTML5 & CSS3 propres',
        desc: 'Balises sémantiques, formulaires, Flexbox et Grid, rendu responsive téléphone et ordinateur.',
      },
      {
        code: 'S4',
        title: 'Bases de JavaScript & logique',
        desc: 'Variables, conditions, boucles, fonctions, DOM et premières interactions.',
      },
    ],
    deliverable: 'Une page vitrine responsive codée à la main et mise en ligne.',
  },
  {
    id: 'mois-2',
    badge: 'MOIS 2',
    bigNum: '02',
    subLabel: 'Semaines 5 à 8',
    shortTitle: 'Coder vite avec l’IA',
    tagRight: '2× / sem. · 3 h',
    headerBg: '#141560',
    headerText: '#FFD700',
    sheetBg: '#FCFBF8',
    sheetBackBg: '#F3EFE6',
    sectionBg: '#F6F8FC',
    accentColor: '#191970',
    hours: '24 h de cours · 8 séances de 3 h',
    title: 'Utiliser l’IA en comprenant le code',
    lead: 'Aller vite grâce à l’IA sans copier-coller aveugle : lire, vérifier, corriger et déployer proprement.',
    liveDays: [2, 5, 9, 12, 16, 19, 23, 26],
    points: [
      {
        code: 'S5',
        title: 'Découper un besoin & prompter',
        desc: 'Formuler une demande technique claire, donner le bon contexte et avancer étape par étape.',
      },
      {
        code: 'S6',
        title: 'Lire, vérifier et corriger',
        desc: 'Comprendre les erreurs console, déboguer, repérer les failles simples (clés exposées, validation).',
      },
      {
        code: 'S7',
        title: 'Construire une interface complète',
        desc: 'Composants réutilisables, formulaires, filtres, états (chargement, erreur, vide).',
      },
      {
        code: 'S8',
        title: 'Git, GitHub & déploiement',
        desc: 'Historiser son travail, publier un dépôt propre et mettre en ligne en continu.',
      },
    ],
    deliverable: 'Une application web interactive publiée avec un dépôt GitHub propre.',
  },
  {
    id: 'mois-3',
    badge: 'MOIS 3',
    bigNum: '03',
    subLabel: 'Semaines 9 à 12',
    shortTitle: 'Projet & soutenance',
    tagRight: '2× / sem. · 3 h',
    headerBg: '#1F2937',
    headerText: '#FFFFFF',
    sheetBg: '#FCFBF8',
    sheetBackBg: '#F2EEE5',
    sectionBg: '#FFFFFF',
    accentColor: '#A86E1A',
    hours: '24 h de cours · 8 séances de 3 h',
    title: 'Projet réel, backend, auth & soutenance',
    lead: 'Relier ton interface à un vrai backend avec authentification, puis défendre ton application devant l’équipe.',
    liveDays: [2, 5, 9, 12, 16, 19, 23, 26],
    points: [
      {
        code: 'S9',
        title: 'Backend & base de données',
        desc: 'Modéliser les tables et relations, requêtes CRUD / API, stockage et règles d’accès.',
      },
      {
        code: 'S10',
        title: 'Authentification & comptes',
        desc: 'Inscription, connexion, déconnexion, sessions persistantes et routes protégées.',
      },
      {
        code: 'S11',
        title: 'Intégration & tests',
        desc: 'Connecter frontend, backend et auth, tester sur smartphone et ordinateur, finitions.',
      },
      {
        code: 'S12',
        title: 'Mise en production & soutenance',
        desc: 'Démo en direct devant jury MIDEESSI, explication de l’architecture et du code.',
      },
    ],
    deliverable: 'Une application web complète en production, soutenue devant jury.',
  },
  {
    id: 'stage',
    badge: 'STAGE',
    bigNum: '4–6',
    subLabel: 'Mois 4 à 6',
    shortTitle: 'Chez MIDEESSI',
    tagRight: 'Télétravail',
    headerBg: '#A86E1A',
    headerText: '#FFFFFF',
    sheetBg: '#FDF9F0',
    sheetBackBg: '#F1E8D5',
    sectionBg: 'linear-gradient(135deg, #FDF9F0 0%, #FAF6EA 46%, #F4EACF 100%)',
    accentColor: '#A86E1A',
    hours: 'Mois 4 à 6 · Encadrement continu',
    title: 'Stage pratique chez MIDEESSI',
    lead: 'Passer de la formation à des missions concrètes en équipe à distance.',
    liveDays: [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26],
    points: [
      {
        code: '01',
        title: 'Missions encadrées',
        desc: 'Contribution à de vraies fonctionnalités et améliorations en télétravail.',
      },
      {
        code: '02',
        title: 'Revues de code',
        desc: 'Retours techniques réguliers pour gagner en rigueur et en autonomie.',
      },
      {
        code: '03',
        title: 'Rythme d’équipe',
        desc: 'Organisation à distance, suivi des tâches et respect des livrables.',
      },
      {
        code: '04',
        title: 'Bilan final',
        desc: 'Point complet sur les compétences acquises pendant les 6 mois.',
      },
    ],
    deliverable: 'Expérience pratique documentée sur des projets encadrés chez MIDEESSI.',
  },
];

const MINI_DAYS = Array.from({ length: 28 }, (_, i) => i + 1);
const LAST_INDEX = CHAPTERS.length - 1;

// Authentic horizontal A-frame desk calendar geometry (px)
const CAL_W = 318;
const CAL_H = 268;
const STRIP_COUNT = 12;
const STRIP_H = CAL_H / STRIP_COUNT; // ~22.33px for ultra-silky curl
const FRONT_TILT = 12; // leans slightly backward for viewing comfort
const REAR_TILT = 344; // -16 deg: rests completely flat on the rear slope (NEVER floating in mid-air!)
const COIL_COUNT = 9;
const COIL_XS = Array.from({ length: COIL_COUNT }, (_, i) => 24 + i * ((CAL_W - 48) / (COIL_COUNT - 1)));

const PAPER_GRAIN_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.58'/%3E%3C/svg%3E\")";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function SheetFrontArt({ ch }: { ch: ProgrammeChapter }) {
  return (
    <div className="mcal-art-front" style={{ background: ch.sheetBg }}>
      {/* Soft top accent band with punched holes matching real Wire-O binding */}
      <div className="mcal-head-strip" style={{ background: ch.headerBg }}>
        <div className="mcal-holes-row" aria-hidden="true">
          {COIL_XS.map((x, idx) => (
            <span
              key={idx}
              className="mcal-hole"
              style={{ left: `${x}px` }}
            />
          ))}
        </div>
        <div className="mcal-head-meta" style={{ color: ch.headerText }}>
          <span>{ch.badge} · {ch.subLabel}</span>
          <span>{ch.tagRight}</span>
        </div>
      </div>

      {/* Editorial matte paper face */}
      <div className="mcal-art-body">
        <div className="mcal-top-row">
          <div className="mcal-num-wrap">
            <span className="mcal-bignum">{ch.bigNum}</span>
          </div>
          <div className="mcal-title-wrap">
            <p className="mcal-short">{ch.shortTitle}</p>
            <p className="mcal-org">MIDEESSI · MICODE 2026</p>
          </div>
        </div>

        <div className="mcal-week-labels" aria-hidden="true">
          <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
        </div>

        <div className="mcal-grid">
          {MINI_DAYS.map((d) => (
            <div
              key={d}
              className={`mcal-day ${
                ch.liveDays.includes(d)
                  ? ch.badge === 'STAGE'
                    ? 'is-gold'
                    : 'is-live'
                  : ''
              }`}
            >
              {d}
            </div>
          ))}
        </div>
      </div>

      {/* Tactile cotton paper grain + subtle horizontal curl crease */}
      <div className="mcal-grain" aria-hidden="true" />
      <div className="mcal-top-crease" aria-hidden="true" />
    </div>
  );
}

function SheetBackArt({ ch }: { ch: ProgrammeChapter }) {
  return (
    <div className="mcal-art-back" style={{ background: ch.sheetBackBg }}>
      {/* Faint reverse ink bleed-through (mirrored vertically as on real uncoated stock!) */}
      <div className="mcal-ghost" aria-hidden="true">
        <div className="mcal-ghost-head" style={{ background: ch.headerBg }} />
        <div className="mcal-ghost-num">{ch.bigNum}</div>
      </div>

      {/* Subtle watermark printed on rear face */}
      <div className="mcal-back-stamp" aria-hidden="true">
        <span className="mcal-back-mark">MICODE</span>
        <span className="mcal-back-sub">{ch.badge} · MIDEESSI</span>
      </div>

      {/* Punched binding holes sit along the bottom edge of the inverted back sheet (next to the coils!) */}
      <div className="mcal-holes-row is-back" aria-hidden="true">
        {COIL_XS.map((x, idx) => (
          <span
            key={idx}
            className="mcal-hole is-back"
            style={{ left: `${x}px` }}
          />
        ))}
      </div>

      <div className="mcal-grain is-back" aria-hidden="true" />
    </div>
  );
}

function StripChain({
  ch,
  k,
  baseAngle,
  dTheta,
  cumAngle,
  underShadow,
}: {
  ch: ProgrammeChapter;
  k: number;
  baseAngle: number;
  dTheta: number;
  cumAngle: number;
  underShadow: number;
}) {
  const angle = k === 0 ? baseAngle : dTheta;
  const worldDeg = cumAngle + angle;
  const rad = (worldDeg * Math.PI) / 180;

  // Directional soft studio key light from slightly above & in front (ny = -0.35, nz = 0.94)
  const frontDot = 0.35 * Math.sin(rad) + 0.94 * Math.cos(rad);
  const frontShade = clamp((0.92 - frontDot) * 0.24, 0, 0.32);
  const frontGlint = clamp((frontDot - 0.88) * 0.35, 0, 0.14);

  const backDot = -frontDot;
  const backShade = clamp((0.85 - backDot) * 0.22, 0, 0.28);

  // Subtle shadow near top edge cast by previous sheet while peeling
  const castHere = k === 0 ? underShadow : underShadow * Math.max(0, 1 - k * 0.18);

  return (
    <div
      className="mcal-strip"
      style={{
        top: k === 0 ? 0 : `${STRIP_H}px`,
        height: `${STRIP_H}px`,
        transform: `rotateX(${angle.toFixed(3)}deg)`,
      }}
    >
      {/* Front face slice */}
      <div
        className={`mcal-strip-face ${k === 0 ? 'is-top' : ''} ${k === STRIP_COUNT - 1 ? 'is-bottom' : ''}`}
      >
        <div
          className="mcal-slice-inner"
          style={{ top: `${-k * STRIP_H}px` }}
        >
          <SheetFrontArt ch={ch} />
        </div>
        <div
          className="mcal-strip-light"
          aria-hidden="true"
          style={{
            background:
              frontGlint > 0.01
                ? `rgba(255, 255, 255, ${frontGlint.toFixed(3)})`
                : `rgba(15, 23, 42, ${Math.min(0.42, frontShade + castHere).toFixed(3)})`,
          }}
        />
      </div>

      {/* Real cotton backside slice (upside-down mapped cleanly so holes stay at coils!) */}
      <div
        className={`mcal-strip-face is-back ${k === 0 ? 'is-back-hinge' : ''} ${k === STRIP_COUNT - 1 ? 'is-back-outer' : ''}`}
      >
        <div
          className="mcal-slice-inner"
          style={{ top: `${-(STRIP_COUNT - 1 - k) * STRIP_H}px` }}
        >
          <SheetBackArt ch={ch} />
        </div>
        <div
          className="mcal-strip-light"
          aria-hidden="true"
          style={{
            background: `rgba(15, 23, 42, ${backShade.toFixed(3)})`,
          }}
        />
      </div>

      {k < STRIP_COUNT - 1 && (
        <StripChain
          ch={ch}
          k={k + 1}
          baseAngle={baseAngle}
          dTheta={dTheta}
          cumAngle={worldDeg}
          underShadow={underShadow}
        />
      )}
    </div>
  );
}

function getSideProgress(progress: number) {
  const safe = clamp(progress, 0, LAST_INDEX);
  const seg = Math.min(LAST_INDEX - 1, Math.floor(safe));
  const frac = safe - seg;
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * frac);
  const fromSide = seg % 2; // 0 = left, 1 = right
  const toSide = (seg + 1) % 2;
  return fromSide + (toSide - fromSide) * eased;
}

function Calendar3D({
  progress,
  activeIndex,
  onNext,
  scale = 1,
}: {
  progress: number;
  activeIndex: number;
  onNext: () => void;
  scale?: number;
}) {
  const [hoverTilt, setHoverTilt] = useState({ rx: 0, ry: 0 });

  // Smoothly turn the calendar face toward whichever side the text sits on (+17° when left, -17° when right)
  const sideP = getSideProgress(progress);
  const baseRotY = scale < 1 ? 15 - sideP * 8 : 17 * (1 - 2 * sideP);
  const baseRotX = -3 + (progress / LAST_INDEX) * 1.5;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scale < 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setHoverTilt({ rx: -ny * 6, ry: nx * 10 });
  };

  const handleMouseLeave = () => setHoverTilt({ rx: 0, ry: 0 });

  return (
    <div
      className="mcal-scene"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        height: `${Math.round(335 * scale)}px`,
      }}
    >
      <div
        className="mcal-scaler"
        style={{
          transform: scale < 1 ? `scale(${scale})` : undefined,
        }}
      >
        <div
          className="mcal-stand"
          style={{
            transform: `rotateX(${baseRotX + hoverTilt.rx}deg) rotateY(${baseRotY + hoverTilt.ry}deg)`,
          }}
        >
          {/* Soft realistic contact shadow strictly underneath the desk easel feet */}
          <div className="mcal-ground-shadow" aria-hidden="true" />
          <div className="mcal-foot-shadow-front" aria-hidden="true" />
          <div className="mcal-foot-shadow-rear" aria-hidden="true" />

          {/* Clean matte alabaster A-frame easel — ZERO black/dark borders! */}
          <div className="mcal-easel-front" aria-hidden="true" />
          <div className="mcal-easel-rear" aria-hidden="true" />
          <div className="mcal-easel-bottom" aria-hidden="true" />

          {/* True geometric A-frame side gussets (warm stone linen board) */}
          <svg
            className="mcal-gusset is-left"
            width="148"
            height="270"
            viewBox="0 0 148 270"
            aria-hidden="true"
          >
            <polygon points="62,0 5,268 141,268" fill="#E6E1D7" />
            <line x1="62" y1="0" x2="5" y2="268" stroke="#F6F3EC" strokeWidth="1.5" />
          </svg>
          <svg
            className="mcal-gusset is-right"
            width="148"
            height="270"
            viewBox="0 0 148 270"
            aria-hidden="true"
          >
            <polygon points="62,0 5,268 141,268" fill="#E0DAD0" />
            <line x1="62" y1="0" x2="5" y2="268" stroke="#F6F3EC" strokeWidth="1.5" />
          </svg>

          {/* Realistic brushed-steel double-loop Wire-O binding rings in true YZ 3D planes! */}
          {COIL_XS.map((x, idx) => (
            <svg
              key={idx}
              className="mcal-ring-3d"
              style={{ left: `${x}px` }}
              width="38"
              height="40"
              viewBox="0 0 38 40"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`mw-${idx}`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#64748B" />
                  <stop offset="32%" stopColor="#E2E8F0" />
                  <stop offset="52%" stopColor="#FFFFFF" />
                  <stop offset="76%" stopColor="#94A3B8" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
              </defs>
              {/* Twin wire back loop */}
              <path
                d="M 5 31 A 15 15 0 1 1 33 31"
                fill="none"
                stroke="#64748B"
                strokeWidth="2.8"
                strokeLinecap="round"
                transform="translate(-1.2, 0)"
                opacity="0.7"
              />
              {/* Twin wire front metallic loop */}
              <path
                d="M 5 31 A 15 15 0 1 1 33 31"
                fill="none"
                stroke={`url(#mw-${idx})`}
                strokeWidth="2.9"
                strokeLinecap="round"
                transform="translate(1.2, 0)"
              />
            </svg>
          ))}

          {/* Flexible 8-strip sheets turning all the way over onto the back slope (12° → 344°)! */}
          {CHAPTERS.map((ch, i) => {
            const localFlip = i < LAST_INDEX ? clamp(progress - i, 0, 1) : 0;
            // Smooth cosine ease: gentle lift, lively mid-turn, soft settle onto rear face
            const e = 0.5 - 0.5 * Math.cos(Math.PI * localFlip);
            const baseAngle = FRONT_TILT + e * (REAR_TILT - FRONT_TILT);

            // Real supple paper curl:
            // - lift-off (e ≈ 0.25): positive bend so bottom peels UP first!
            // - crest (e ≈ 0.5): gentle curl over the coils so sheet arcs naturally!
            // - landing (e ≈ 0.75): negative trail so bottom glides softly onto rear slope!
            const dTheta =
              Math.sin(2 * Math.PI * e) * 4.5 +
              Math.sin(Math.PI * e) * 3.4;

            // Continuous paper stack depth — ZERO snapping or z-fighting
            const zStart = (LAST_INDEX - i) * 1.9 + 0.8;
            const zEnd = -(i + 1) * 1.9 - 0.8;
            const zOffset = zStart + (zEnd - zStart) * e;

            // Subtle cast shadow onto the sheet beneath as the top sheet lifts away
            const prevLocalFlip = i > 0 ? clamp(progress - (i - 1), 0, 1) : 1;
            const underShadow = i > 0 && prevLocalFlip < 0.85 ? (1 - prevLocalFlip / 0.85) * 0.16 : 0;

            // Seamless flat sheet at rest (0 subpixel strip seams on mobile/Retina!); 12-strip curl during flip!
            const isRestFront = localFlip <= 0.002;
            const isRestBack = localFlip >= 0.998;

            return (
              <div
                key={ch.id}
                className="mcal-sheet-anchor"
                onClick={onNext}
                title="Cliquer pour tourner la feuille"
                style={{
                  transform: `translateZ(${zOffset.toFixed(2)}px)`,
                  pointerEvents: i === activeIndex ? 'auto' : 'none',
                }}
              >
                {isRestFront ? (
                  <div
                    className="mcal-flat-sheet"
                    style={{ transform: `rotateX(${FRONT_TILT}deg)` }}
                  >
                    <SheetFrontArt ch={ch} />
                    {underShadow > 0.005 && (
                      <div
                        className="mcal-strip-light"
                        aria-hidden="true"
                        style={{
                          borderRadius: '4px 4px 11px 11px',
                          background: `linear-gradient(180deg, rgba(15,23,42,${underShadow.toFixed(3)}) 0%, rgba(15,23,42,0) 75%)`,
                        }}
                      />
                    )}
                  </div>
                ) : isRestBack ? (
                  <div
                    className="mcal-flat-sheet is-back"
                    style={{ transform: `rotateX(${REAR_TILT}deg)` }}
                  >
                    <div className="mcal-flat-back-inner">
                      <SheetBackArt ch={ch} />
                    </div>
                  </div>
                ) : (
                  <StripChain
                    ch={ch}
                    k={0}
                    baseAngle={baseAngle}
                    dTheta={dTheta}
                    cumAngle={0}
                    underShadow={underShadow}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Calendar2DMobile({
  activeIndex,
  onSelect,
}: {
  activeIndex: number;
  onSelect: (idx: number) => void;
}) {
  const touchStartX = useRef<number | null>(null);
  const active = CHAPTERS[activeIndex];

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const dx = endX - touchStartX.current;
    touchStartX.current = null;
    if (dx < -40 && activeIndex < LAST_INDEX) onSelect(activeIndex + 1);
    if (dx > 40 && activeIndex > 0) onSelect(activeIndex - 1);
  };

  return (
    <div
      className="m2d-wrap"
      onClick={() => onSelect((activeIndex + 1) % CHAPTERS.length)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect((activeIndex + 1) % CHAPTERS.length);
        }
      }}
      aria-label={`Calendrier ${active.badge} — toucher pour voir la suite`}
    >
      {/* Tactile stacked sheet edges underneath (pure flat 2D, zero 3D!) */}
      <div className="m2d-stack-2" aria-hidden="true" />
      <div className="m2d-stack-1" aria-hidden="true" />

      <div className="m2d-card">
        {/* Crisp 2D silver wire loops */}
        <div className="m2d-rings" aria-hidden="true">
          {COIL_XS.map((_, idx) => (
            <span key={idx} className="m2d-ring" />
          ))}
        </div>

        {/* Fixed header band with smooth color transition */}
        <div
          className="m2d-header"
          style={{ backgroundColor: active.headerBg }}
        >
          <div className="m2d-holes" aria-hidden="true">
            {COIL_XS.map((_, idx) => (
              <span key={idx} className="m2d-hole" />
            ))}
          </div>
          <div className="m2d-head-meta" style={{ color: active.headerText }}>
            <span>{active.badge} · {active.subLabel}</span>
            <span>{active.tagRight}</span>
          </div>
        </div>

        {/* Lightweight 2D stacked sheets switching with pure opacity + translate3d */}
        <div className="m2d-body-stage">
          {CHAPTERS.map((ch, i) => {
            const state =
              i === activeIndex ? 'is-active' : i < activeIndex ? 'is-prev' : 'is-next';
            return (
              <div
                key={ch.id}
                className={`m2d-sheet ${state}`}
                style={{ backgroundColor: ch.sheetBg }}
                aria-hidden={i !== activeIndex}
              >
                <div className="m2d-top-row">
                  <span className="m2d-bignum">{ch.bigNum}</span>
                  <div className="m2d-title-wrap">
                    <p className="m2d-short">{ch.shortTitle}</p>
                    <p className="m2d-org">MIDEESSI · MICODE 2026</p>
                  </div>
                </div>

                <div className="m2d-week-labels" aria-hidden="true">
                  <span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span>
                </div>

                <div className="m2d-grid">
                  {MINI_DAYS.map((d) => (
                    <div
                      key={d}
                      className={`m2d-day ${
                        ch.liveDays.includes(d)
                          ? ch.badge === 'STAGE'
                            ? 'is-gold'
                            : 'is-live'
                          : ''
                      }`}
                    >
                      {d}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function MicodeProgramme() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px)').matches : false,
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stickyInnerRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([null, null, null, null]);
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;
  const [travelX, setTravelX] = useState(0);

  useEffect(() => {
    document.title = 'Programme MICODE — MIDEESSI Learn';
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 900px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    let rafId = 0;
    let targetP = 0;
    let currentP = 0;
    let lastActive = -1;

    const computeTarget = () => {
      const vh = Math.max(1, window.innerHeight);

      if (isMobileRef.current) {
        const track = trackRef.current;
        if (!track) return 0;
        const rect = track.getBoundingClientRect();
        const startTop = 64;
        const scrollable = Math.max(1, rect.height - (vh - startTop));
        const scrolled = Math.max(0, startTop - rect.top);
        return clamp((scrolled / scrollable) * LAST_INDEX, 0, LAST_INDEX);
      }

      const probe = window.scrollY + vh * 0.5;
      const secs = chapterRefs.current;
      const anchors = secs.map((sec, idx) =>
        sec ? sec.getBoundingClientRect().top + window.scrollY + sec.offsetHeight * 0.5 : idx * vh,
      );

      if (probe <= anchors[0]) return 0;
      if (probe >= anchors[LAST_INDEX]) return LAST_INDEX;
      for (let i = 0; i < LAST_INDEX; i += 1) {
        if (probe >= anchors[i] && probe <= anchors[i + 1]) {
          const span = Math.max(1, anchors[i + 1] - anchors[i]);
          return i + (probe - anchors[i]) / span;
        }
      }
      return 0;
    };

    const tick = () => {
      const diff = targetP - currentP;
      if (Math.abs(diff) > 0.001) {
        currentP += diff * 0.14;
        setProgress(currentP);
        const rounded = clamp(Math.round(currentP), 0, LAST_INDEX);
        if (rounded !== lastActive) {
          lastActive = rounded;
          setActiveIndex(rounded);
        }
        rafId = requestAnimationFrame(tick);
      } else {
        currentP = targetP;
        setProgress(currentP);
        const rounded = clamp(Math.round(currentP), 0, LAST_INDEX);
        if (rounded !== lastActive) {
          lastActive = rounded;
          setActiveIndex(rounded);
        }
        rafId = 0;
      }
    };

    const syncTravel = () => {
      if (isMobileRef.current || !stickyInnerRef.current) {
        setTravelX(0);
        return;
      }
      setTravelX(Math.max(0, stickyInnerRef.current.clientWidth - 420));
    };

    const onScroll = () => {
      targetP = computeTarget();
      if (isMobileRef.current) {
        // Mobile: zero continuous rAF / setProgress re-renders — update only when the month changes!
        const rounded = clamp(Math.round(targetP), 0, LAST_INDEX);
        if (rounded !== lastActive) {
          lastActive = rounded;
          setActiveIndex(rounded);
        }
        return;
      }
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onResize = () => {
      syncTravel();
      onScroll();
    };

    syncTravel();
    targetP = computeTarget();
    currentP = targetP;
    setProgress(currentP);
    const initIdx = clamp(Math.round(currentP), 0, LAST_INDEX);
    lastActive = initIdx;
    setActiveIndex(initIdx);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [isMobile]);

  const scrollToChapter = (idx: number) => {
    const safeIdx = clamp(idx, 0, LAST_INDEX);
    if (isMobileRef.current) {
      const track = trackRef.current;
      if (!track) return;
      const vh = Math.max(1, window.innerHeight);
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - (vh - 64));
      const targetY = trackTop - 64 + (safeIdx / LAST_INDEX) * scrollable;
      window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      return;
    }

    const sec = chapterRefs.current[safeIdx];
    if (!sec) return;
    const secTop = sec.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, secTop - 64), behavior: 'smooth' });
  };

  const activeChapter = CHAPTERS[activeIndex];

  return (
    <>
      <SEO
        title="Programme MICODE — MIDEESSI Learn"
        description="Découvre le programme MICODE : 3 mois de formation pratique en télétravail (2 séances de 3 h par semaine, 72 h en direct) suivis de 3 mois de stage chez MIDEESSI."
      />

      <style>{`
        .prog-hero {
          background:
            radial-gradient(48% 68% at 50% 24%, #FFFFFF 0%, rgba(255,255,255,0.72) 44%, rgba(210,220,238,0) 78%),
            linear-gradient(180deg, #DDE3F0 0%, #E7ECF5 62%, #FFFFFF 100%);
        }

        /* Pure GPU centered MICODE wordmark tilt */
        @keyframes prog-m-push {
          0%, 12% { transform: translate3d(0, 0, 0); }
          36%, 64% { transform: translate3d(-0.11em, 0, 0); }
          88%, 100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes prog-i-tilt-c {
          0%, 12% { transform: translate3d(0, 0, 0) rotate(0deg); }
          36%, 64% { transform: translate3d(0, 0, 0) rotate(18deg); }
          88%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
        }
        @keyframes prog-code-push-c {
          0%, 12% { transform: translate3d(0, 0, 0); }
          36%, 64% { transform: translate3d(0.11em, 0, 0); }
          88%, 100% { transform: translate3d(0, 0, 0); }
        }
        .prog-title-m {
          display: inline-block;
          backface-visibility: hidden;
          animation: prog-m-push 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
        }
        .prog-title-i {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          transform-origin: 50% 50%;
          backface-visibility: hidden;
          animation: prog-i-tilt-c 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
        }
        .prog-title-code {
          display: inline-block;
          backface-visibility: hidden;
          animation: prog-code-push-c 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
        }

        /* ── REALISTIC MATTE A-FRAME WIRE-O DESK CALENDAR ── */
        .mcal-scene {
          perspective: 1450px;
          perspective-origin: 50% 38%;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          user-select: none;
        }
        .mcal-scaler {
          display: flex;
          align-items: center;
          justify-content: center;
          transform-style: preserve-3d;
          transform-origin: center center;
        }
        .mcal-stand {
          position: relative;
          width: ${CAL_W}px;
          height: ${CAL_H}px;
          transform-style: preserve-3d;
          transition: transform 180ms ease-out;
          will-change: transform;
        }

        /* Ground contact shadows strictly on the desk plane y = 268px */
        .mcal-ground-shadow {
          position: absolute;
          left: -14px;
          right: -14px;
          top: 268px;
          height: 170px;
          border-radius: 50%;
          background: radial-gradient(50% 50% at 50% 46%, rgba(15, 23, 42, 0.16) 0%, rgba(15, 23, 42, 0.06) 50%, rgba(15, 23, 42, 0) 78%);
          transform-origin: center top;
          transform: translate3d(0, -85px, -10px) rotateX(90deg);
          filter: blur(10px);
          pointer-events: none;
        }
        .mcal-foot-shadow-front {
          position: absolute;
          left: -2px;
          right: -2px;
          top: 268px;
          height: 22px;
          border-radius: 50%;
          background: rgba(15, 23, 42, 0.22);
          transform-origin: center center;
          transform: translate3d(0, -11px, 56px) rotateX(90deg);
          filter: blur(6px);
          pointer-events: none;
        }
        .mcal-foot-shadow-rear {
          position: absolute;
          left: -2px;
          right: -2px;
          top: 268px;
          height: 20px;
          border-radius: 50%;
          background: rgba(15, 23, 42, 0.16);
          transform-origin: center center;
          transform: translate3d(0, -10px, -77px) rotateX(90deg);
          filter: blur(7px);
          pointer-events: none;
        }

        /* Clean warm alabaster / stone easel boards — NO black borders! */
        .mcal-easel-front {
          position: absolute;
          left: 0;
          top: 0;
          width: ${CAL_W}px;
          height: 274px;
          border-radius: 4px 4px 12px 12px;
          background: linear-gradient(180deg, #F4F1EB 0%, #EAE4D9 100%);
          border: 1px solid rgba(15, 23, 42, 0.06);
          transform-origin: 50% 0%;
          transform: rotateX(${FRONT_TILT}deg) translateZ(-2px);
          pointer-events: none;
        }
        .mcal-easel-rear {
          position: absolute;
          left: 0;
          top: 0;
          width: ${CAL_W}px;
          height: 279px;
          border-radius: 4px 4px 12px 12px;
          background: linear-gradient(180deg, #E3DDD2 0%, #D8D1C4 100%);
          border: 1px solid rgba(15, 23, 42, 0.05);
          transform-origin: 50% 0%;
          transform: rotateX(-16deg) translateZ(2px);
          pointer-events: none;
        }
        .mcal-easel-bottom {
          position: absolute;
          left: 0;
          top: 268px;
          width: ${CAL_W}px;
          height: 134px;
          background: #DFD9CE;
          transform-origin: center top;
          transform: translateZ(57px) rotateX(-90deg);
          pointer-events: none;
        }

        /* Exact triangular side gussets of the A-frame stand */
        .mcal-gusset {
          position: absolute;
          top: 0;
          transform-origin: 0 0;
          pointer-events: none;
        }
        .mcal-gusset.is-left {
          left: 0;
          transform: translateZ(62px) rotateY(90deg);
        }
        .mcal-gusset.is-right {
          left: ${CAL_W}px;
          transform: translateZ(62px) rotateY(90deg);
        }

        /* True 3D brushed steel twin-wire binding coils in YZ planes */
        .mcal-ring-3d {
          position: absolute;
          top: -16px;
          transform-origin: 0 0;
          transform: translateZ(19px) rotateY(90deg);
          pointer-events: none;
          overflow: visible;
        }

        /* Flexible 8-strip articulated paper sheet */
        .mcal-sheet-anchor {
          position: absolute;
          left: 1px;
          top: 0;
          width: ${CAL_W - 2}px;
          height: ${CAL_H}px;
          transform-origin: 50% 0%;
          transform-style: preserve-3d;
          cursor: pointer;
        }
        .mcal-strip {
          position: absolute;
          left: 0;
          width: 100%;
          transform-origin: 50% 0%;
          transform-style: preserve-3d;
        }
        .mcal-strip-face {
          position: absolute;
          left: 0;
          top: -0.6px;
          width: 100%;
          height: calc(100% + 1.2px);
          overflow: hidden;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .mcal-flat-sheet {
          position: absolute;
          inset: 0;
          transform-origin: 50% 0%;
          transform-style: preserve-3d;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .mcal-flat-sheet.is-back {
          backface-visibility: visible;
        }
        .mcal-flat-back-inner {
          position: absolute;
          inset: 0;
          transform: rotateX(180deg);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .mcal-strip-face.is-top {
          border-radius: 4px 4px 0 0;
        }
        .mcal-strip-face.is-bottom {
          border-radius: 0 0 11px 11px;
        }
        .mcal-strip-face.is-back {
          transform: rotateX(180deg);
        }
        .mcal-strip-face.is-back-hinge {
          border-radius: 0 0 4px 4px;
        }
        .mcal-strip-face.is-back-outer {
          border-radius: 11px 11px 0 0;
        }
        .mcal-slice-inner {
          position: absolute;
          left: 0;
          width: 100%;
          height: ${CAL_H}px;
        }
        .mcal-strip-light {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }

        /* Front printed editorial artwork (uncoated cotton stock) */
        .mcal-art-front {
          position: relative;
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
          border-radius: 4px 4px 11px 11px;
          overflow: hidden;
        }
        .mcal-head-strip {
          position: relative;
          height: 52px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 0 20px 9px;
        }
        .mcal-holes-row {
          position: absolute;
          top: 9px;
          left: 0;
          right: 0;
          height: 10px;
          pointer-events: none;
        }
        .mcal-holes-row.is-back {
          top: auto;
          bottom: 9px;
        }
        .mcal-hole {
          position: absolute;
          width: 10px;
          height: 10px;
          margin-left: -5px;
          border-radius: 999px;
          background: #E7E2D8;
          box-shadow: inset 0 1.5px 2.5px rgba(15, 23, 42, 0.32);
        }
        .mcal-hole.is-back {
          background: #DBD5C9;
          box-shadow: inset 0 -1.5px 2.5px rgba(15, 23, 42, 0.28);
        }
        .mcal-head-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          white-space: nowrap;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .mcal-art-body {
          flex: 1;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 13px 20px 14px;
        }
        .mcal-top-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 12px;
        }
        .mcal-bignum {
          font-size: 54px;
          font-weight: 800;
          line-height: 0.88;
          letter-spacing: -0.055em;
          color: #191970;
        }
        .mcal-title-wrap {
          text-align: right;
        }
        .mcal-short {
          margin: 0;
          font-size: 13.5px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.2;
        }
        .mcal-org {
          margin: 3px 0 0;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
          color: #94A3B8;
        }
        .mcal-week-labels {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
          margin-top: 6px;
          text-align: center;
          font-size: 8.5px;
          font-weight: 700;
          color: #94A3B8;
        }
        .mcal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
          margin-top: 3px;
        }
        .mcal-day {
          height: 21px;
          border-radius: 5px;
          background: rgba(15, 23, 42, 0.045);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9.5px;
          font-weight: 600;
          color: #64748B;
        }
        .mcal-day.is-live {
          background: #191970;
          color: #FFFFFF;
        }
        .mcal-day.is-gold {
          background: #EFE2C0;
          color: #7A4E0B;
        }

        /* Back uncoated cotton paper artwork */
        .mcal-art-back {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 11px 11px 4px 4px;
          box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.06);
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .mcal-ghost {
          position: absolute;
          inset: 0;
          transform: scaleY(-1);
          opacity: 0.06;
          pointer-events: none;
        }
        .mcal-ghost-head {
          height: 52px;
          width: 100%;
        }
        .mcal-ghost-num {
          padding: 14px 20px;
          font-size: 54px;
          font-weight: 800;
          color: #0F172A;
          line-height: 0.88;
        }
        .mcal-back-stamp {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          color: rgba(25, 25, 112, 0.22);
        }
        .mcal-back-mark {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: -0.04em;
        }
        .mcal-back-sub {
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.16em;
        }

        /* Real uncoated cotton-rag fiber texture overlay */
        .mcal-grain {
          position: absolute;
          inset: 0;
          background-image: ${PAPER_GRAIN_URI};
          background-size: 160px 160px;
          opacity: 0.08;
          mix-blend-mode: multiply;
          pointer-events: none;
        }
        .mcal-grain.is-back {
          opacity: 0.11;
        }
        .mcal-top-crease {
          position: absolute;
          left: 0;
          right: 0;
          top: 52px;
          height: 6px;
          background: linear-gradient(180deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0) 100%);
          pointer-events: none;
        }

        /* ── LIGHTWEIGHT 2D MOBILE CALENDAR (zero 3D, zero SVG noise, pure GPU opacity + translate3d) ── */
        .m2d-wrap {
          position: relative;
          width: 100%;
          max-width: 316px;
          margin: 0 auto;
          padding-top: 8px;
          padding-bottom: 10px;
          cursor: pointer;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
        }
        .m2d-stack-1,
        .m2d-stack-2 {
          position: absolute;
          border-radius: 12px;
          pointer-events: none;
        }
        .m2d-stack-1 {
          left: 6px;
          right: 6px;
          bottom: 5px;
          height: 22px;
          background: #F1EEE8;
          border: 1px solid rgba(15, 23, 42, 0.06);
        }
        .m2d-stack-2 {
          left: 12px;
          right: 12px;
          bottom: 0;
          height: 22px;
          background: #E6E1D7;
          border: 1px solid rgba(15, 23, 42, 0.05);
        }
        .m2d-card {
          position: relative;
          z-index: 2;
          border-radius: 12px;
          background: #FCFBF8;
          border: 1px solid rgba(15, 23, 42, 0.08);
          box-shadow: 0 10px 26px rgba(15, 23, 42, 0.09);
        }
        .m2d-rings {
          position: absolute;
          top: -8px;
          left: 18px;
          right: 18px;
          display: flex;
          justify-content: space-between;
          pointer-events: none;
          z-index: 4;
        }
        .m2d-ring {
          width: 6px;
          height: 18px;
          border-radius: 999px;
          background: linear-gradient(90deg, #64748B 0%, #E2E8F0 40%, #FFFFFF 60%, #94A3B8 100%);
          box-shadow: 0 2px 4px rgba(15, 23, 42, 0.2);
        }
        .m2d-header {
          position: relative;
          height: 48px;
          border-radius: 11px 11px 0 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 0 16px 8px;
          transition: background-color 280ms ease;
        }
        .m2d-holes {
          position: absolute;
          top: 7px;
          left: 16px;
          right: 16px;
          display: flex;
          justify-content: space-between;
          pointer-events: none;
        }
        .m2d-hole {
          width: 9px;
          height: 9px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.78);
        }
        .m2d-head-meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          white-space: nowrap;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }
        .m2d-body-stage {
          position: relative;
          height: 196px;
          overflow: hidden;
          border-radius: 0 0 11px 11px;
        }
        .m2d-sheet {
          position: absolute;
          inset: 0;
          padding: 12px 16px 13px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          transition: opacity 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: opacity, transform;
        }
        .m2d-sheet.is-active {
          opacity: 1;
          transform: translate3d(0, 0, 0);
          pointer-events: auto;
        }
        .m2d-sheet.is-prev {
          opacity: 0;
          transform: translate3d(0, -10px, 0);
          pointer-events: none;
        }
        .m2d-sheet.is-next {
          opacity: 0;
          transform: translate3d(0, 10px, 0);
          pointer-events: none;
        }
        .m2d-top-row {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 10px;
        }
        .m2d-bignum {
          font-size: 42px;
          font-weight: 800;
          line-height: 0.9;
          letter-spacing: -0.055em;
          color: #191970;
        }
        .m2d-title-wrap {
          text-align: right;
        }
        .m2d-short {
          margin: 0;
          font-size: 13px;
          font-weight: 700;
          color: #0F172A;
          line-height: 1.2;
        }
        .m2d-org {
          margin: 2px 0 0;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
          color: #94A3B8;
        }
        .m2d-week-labels {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
          margin-top: 6px;
          text-align: center;
          font-size: 8.5px;
          font-weight: 700;
          color: #94A3B8;
        }
        .m2d-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }
        .m2d-day {
          height: 20px;
          border-radius: 5px;
          background: rgba(15, 23, 42, 0.045);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9.5px;
          font-weight: 600;
          color: #64748B;
        }
        .m2d-day.is-live {
          background: #191970;
          color: #FFFFFF;
        }
        .m2d-day.is-gold {
          background: #EFE2C0;
          color: #7A4E0B;
        }
        @keyframes m2d-text-in {
          from { opacity: 0; transform: translate3d(0, 6px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .m2d-fade-swap {
          animation: m2d-text-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .prog-title-m,
          .prog-title-i,
          .prog-title-code,
          .m2d-fade-swap {
            animation: none;
            transform: none;
          }
          .m2d-sheet,
          .m2d-header {
            transition: none;
          }
        }
      `}</style>

      <div className="bg-white text-[#0F172A] pt-[64px]">
        {/* ═══════════════════════════════════════════════
            1. HERO CENTRÉ : GRAND TITRE MICODE + DESCRIPTION POUSSÉE
            ═══════════════════════════════════════════════ */}
        <section className="prog-hero">
          <div className="mx-auto max-w-[960px] px-6 lg:px-12 py-14 sm:py-20 lg:min-h-[calc(100svh-64px)] flex flex-col items-center justify-center text-center">
            <Link
              to={ROUTES.APPRENDRE}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#191970] transition-colors"
            >
              <ArrowLeft size={16} />
              Retour à MICODE
            </Link>

            <h1
              className="mt-8 font-extrabold text-[#191970] leading-[0.92] inline-flex items-center justify-center whitespace-nowrap"
              style={{
                fontSize: 'clamp(56px, 9.5vw, 112px)',
                letterSpacing: '-0.048em',
              }}
              aria-label="MICODE"
            >
              <span className="prog-title-m">M</span>
              <span
                className="inline-flex items-center justify-center shrink-0"
                style={{ width: '0.28em', height: '0.72em', margin: '0 0.03em' }}
                aria-hidden="true"
              >
                <span className="prog-title-i">I</span>
              </span>
              <span className="prog-title-code">CODE</span>
            </h1>

            <p className="mt-6 max-w-[700px] text-xl sm:text-2xl font-semibold text-[#0F172A] leading-snug tracking-[-0.02em]">
              Le programme complet pour apprendre à coder avec l’IA — même avec juste un smartphone — et livrer une vraie application web en 3 mois.
            </p>

            <p className="mt-4 max-w-[680px] text-[15px] sm:text-base leading-relaxed text-[#475569]">
              Pendant <strong className="font-semibold text-[#0F172A]">12 semaines en télétravail</strong>, tu suis{' '}
              <strong className="font-semibold text-[#0F172A]">2 séances en direct de 3 heures par semaine</strong>{' '}
              (72 h encadrées au total). On part de zéro — fonctionnement d’Internet, serveurs, réflexion d’interface — puis tu apprends à utiliser l’IA pour aller vite tout en comprenant chaque ligne de code, avant de construire et soutenir une application complète avec backend et authentification, suivie de{' '}
              <strong className="font-semibold text-[#0F172A]">3 mois de stage chez MIDEESSI</strong>.
            </p>

            <div className="mt-8 grid grid-cols-2 sm:flex sm:flex-wrap items-baseline justify-center gap-x-10 gap-y-4 border-t border-[#191970]/10 pt-6 w-full max-w-[820px]">
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-[#191970]">2 × 3 h</p>
                <p className="text-xs text-[#64748B]">par semaine</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-[#191970]">72 h</p>
                <p className="text-xs text-[#64748B]">de cours en direct</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-[#191970]">3 + 3 mois</p>
                <p className="text-xs text-[#64748B]">formation + stage</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-extrabold text-[#191970]">45 000 FCFA</p>
                <p className="text-xs text-[#64748B]">15 000 F / mois · Inscr. 5 000 F</p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => scrollToChapter(0)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#191970] border-[1.5px] border-transparent px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_26px_rgba(25,25,112,0.2)] hover:bg-[#141560] transition-all"
              >
                Parcourir le calendrier
                <ArrowDown size={15} />
              </button>
              <Link
                to={ROUTES.MICODE_INSCRIPTION}
                className="inline-flex items-center justify-center rounded-full border-[1.5px] border-[#191970]/20 bg-white/90 px-6 py-3.5 text-sm font-semibold text-[#191970] hover:bg-white transition-all"
              >
                S’inscrire
              </Link>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            2. PARCOURS SCROLL-DRIVEN (PRINCIPE ESSOR)
            ═══════════════════════════════════════════════ */}
        {isMobile ? (
          <div ref={trackRef} className="relative" style={{ height: '280svh' }}>
            <div
              className="sticky top-[64px] h-[calc(100svh-64px)] overflow-hidden transition-colors duration-300 flex flex-col justify-start px-5 pt-5 pb-6"
              style={{ background: activeChapter.sectionBg }}
            >
              {/* En-tête mobile sans carte : eyebrow + titre directement en haut */}
              <div key={`h-${activeChapter.id}`} className="text-center shrink-0 m2d-fade-swap">
                <p
                  className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: activeChapter.accentColor }}
                >
                  {activeChapter.badge} · {activeChapter.hours}
                </p>
                <h2 className="mt-1.5 text-[22px] font-extrabold text-[#191970] leading-[1.16] tracking-[-0.025em] max-w-[340px] mx-auto">
                  {activeChapter.title}
                </h2>
              </div>

              {/* Calendrier 2D ultra-léger (zéro 3D, transition opacity + translate3d fluide) */}
              <div className="mt-4 shrink-0">
                <Calendar2DMobile
                  activeIndex={activeIndex}
                  onSelect={(idx) => scrollToChapter(idx)}
                />
              </div>

              {/* Sélecteur d’onglets discret sous le calendrier */}
              <div className="mt-4 flex items-center justify-center gap-1.5 shrink-0">
                {CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToChapter(idx)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      activeIndex === idx
                        ? 'bg-[#191970] text-white'
                        : 'border border-[#191970]/15 bg-white/75 text-[#475569]'
                    }`}
                  >
                    {ch.badge === 'STAGE' ? 'Stage' : `Mois ${idx + 1}`}
                  </button>
                ))}
              </div>

              {/* Liste épurée SANS carte derrière, remontée pour une lecture naturelle */}
              <div className="mt-4 mx-auto w-full max-w-[380px]">
                <div key={`b-${activeChapter.id}`} className="m2d-fade-swap">
                  <ul className="divide-y divide-[#191970]/10 border-y border-[#191970]/10 text-[12.5px] text-[#334155]">
                    {activeChapter.points.map((pt) => (
                      <li key={pt.code} className="flex items-baseline gap-3 py-2">
                        <span className="w-6 shrink-0 text-[11px] font-extrabold text-[#191970]">
                          {pt.code}
                        </span>
                        <span className="font-medium text-[#0F172A]">{pt.title}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-start gap-2 text-[12px] leading-snug text-[#475569]">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#191970] text-white">
                      <Check size={10} strokeWidth={3} />
                    </span>
                    <span>
                      <strong className="font-semibold text-[#191970]">Livrable :</strong>{' '}
                      {activeChapter.deliverable}
                    </span>
                  </p>
                </div>
                <div className="mt-4">
                  <Link
                    to={ROUTES.MICODE_INSCRIPTION}
                    className="inline-flex w-full items-center justify-center rounded-full bg-[#191970] px-6 py-3 text-[13px] font-semibold text-white shadow-[0_10px_22px_rgba(25,25,112,0.18)] active:scale-[0.99] transition-transform"
                  >
                    S’inscrire
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div ref={trackRef} className="relative">
            {/* Calendrier 3D sticky qui alterne gauche / droite au défilement */}
            <div className="pointer-events-none absolute inset-0 z-20">
              <div className="sticky top-[64px] h-[calc(100svh-64px)] mx-auto max-w-[1180px] px-6 lg:px-12 flex items-end pb-16">
                <div ref={stickyInnerRef} className="relative w-full">
                  <div
                    className="pointer-events-auto flex w-[420px] flex-col items-center will-change-transform"
                    style={{
                      transform: `translate3d(${(getSideProgress(progress) * travelX).toFixed(2)}px, 0, 0)`,
                    }}
                  >
                    <Calendar3D
                      progress={progress}
                      activeIndex={activeIndex}
                      onNext={() => scrollToChapter((activeIndex + 1) % CHAPTERS.length)}
                    />

                    <div className="mt-7 flex items-center gap-1.5 rounded-full bg-white/94 border border-[#E2E8F0] p-1 shadow-[0_6px_20px_rgba(15,23,42,0.05)] backdrop-blur-md">
                      {CHAPTERS.map((ch, idx) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => scrollToChapter(idx)}
                          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                            activeIndex === idx
                              ? 'bg-[#191970] text-white'
                              : 'text-[#475569] hover:text-[#191970]'
                          }`}
                        >
                          {ch.badge === 'STAGE' ? 'Stage' : `Mois ${idx + 1}`}
                        </button>
                      ))}
                    </div>

                    <p className="mt-3 text-xs text-[#94A3B8]">
                      Scrolle ou clique sur la feuille pour tourner
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {CHAPTERS.map((ch, idx) => {
              const isCalRight = idx % 2 === 1;
              return (
                <section
                  key={ch.id}
                  id={ch.id}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  className="relative min-h-[calc(100svh-64px)] scroll-mt-[64px] flex items-center"
                  style={{ background: ch.sectionBg }}
                >
                  <div
                    className={`mx-auto w-full max-w-[1180px] px-6 lg:px-12 grid gap-14 py-8 ${
                      isCalRight
                        ? 'grid-cols-[minmax(0,1fr)_420px]'
                        : 'grid-cols-[420px_minmax(0,1fr)]'
                    }`}
                  >
                    {!isCalRight && <div aria-hidden="true" />}

                    <div className="max-w-[580px]">
                      <p
                        className="text-xs font-bold uppercase tracking-[0.14em]"
                        style={{ color: ch.accentColor }}
                      >
                        {ch.badge} · {ch.hours}
                      </p>
                      <h2
                        className="mt-2 font-extrabold text-[#191970] tracking-tight"
                        style={{
                          fontSize: 'clamp(28px, 3.1vw, 40px)',
                          lineHeight: 1.07,
                          letterSpacing: '-0.03em',
                        }}
                      >
                        {ch.title}
                      </h2>
                      <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#475569]">
                        {ch.lead}
                      </p>

                      <div className="mt-5 divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
                        {ch.points.map((pt) => (
                          <div key={pt.code} className="flex gap-4 py-2.5">
                            <span className="w-7 shrink-0 pt-0.5 text-xs font-extrabold text-[#191970]">
                              {pt.code}
                            </span>
                            <div>
                              <h3 className="text-[14.5px] font-bold text-[#0F172A]">{pt.title}</h3>
                              <p className="mt-0.5 text-[13.5px] leading-snug text-[#475569]">
                                {pt.desc}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div
                        className={`mt-4 rounded-2xl border px-4 py-3 flex items-start gap-3 ${
                          ch.badge === 'STAGE'
                            ? 'bg-white/85 border-[#E6DAC0]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0]'
                        }`}
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#191970] text-white">
                          <Check size={12} strokeWidth={3} />
                        </span>
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#191970]">
                            Livrable
                          </p>
                          <p className="mt-0.5 text-[13.5px] leading-snug text-[#334155]">{ch.deliverable}</p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <Link
                          to={ROUTES.MICODE_INSCRIPTION}
                          className="inline-flex items-center justify-center rounded-full bg-[#191970] px-7 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(25,25,112,0.18)] hover:bg-[#141560] transition-colors"
                        >
                          S’inscrire
                        </Link>
                      </div>
                    </div>

                    {isCalRight && <div aria-hidden="true" />}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* ═══════════════════════════════════════════════
            3. COHORTE MOBILE VS COHORTE ORDI
            ═══════════════════════════════════════════════ */}
        <section className="py-16 sm:py-20 bg-white border-t border-[#EEF1F5]">
          <div className="mx-auto max-w-[1180px] px-6 lg:px-12">
            <div className="max-w-[580px]">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#A86E1A]">
                Deux cohortes, même niveau
              </p>
              <h2 className="mt-2.5 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#191970]">
                Même programme sur smartphone ou ordinateur
              </h2>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-[#E2E8F0] bg-[#FAFAFA] p-6">
                <div className="flex h-[140px] w-[110px] shrink-0 items-center justify-center">
                  <img
                    src="/micode-device-mobile.webp"
                    alt="Cohorte Mobile — smartphone"
                    className="h-full w-auto object-contain mix-blend-multiply"
                    loading="lazy"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="text-lg font-extrabold text-[#191970]">MICODE Mobile</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                    Éditeur dans le navigateur, environnement cloud, GitHub web et outils IA accessibles sur téléphone.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-[#E2E8F0] bg-[#FAFAFA] p-6">
                <div className="flex h-[140px] w-[150px] shrink-0 items-center justify-center">
                  <img
                    src="/micode-device-pc.webp"
                    alt="Cohorte Ordi — ordinateur"
                    className="max-h-full w-full object-contain mix-blend-multiply"
                    loading="lazy"
                  />
                </div>
                <div className="text-center sm:text-left">
                  <h3 className="text-lg font-extrabold text-[#191970]">MICODE Ordi</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                    Éditeur local, terminal, Git, Node.js et assistants IA directement sur ton PC ou Mac.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            4. BANDEAU FINAL D’INSCRIPTION
            ═══════════════════════════════════════════════ */}
        <section className="bg-[#191970] py-14 sm:py-16 text-white">
          <div className="mx-auto max-w-[1180px] px-6 lg:px-12 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#FFD700]">
                Inscriptions : du 16 au 26 décembre 2026
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Prêt à rejoindre MICODE ?
              </h2>
              <p className="mt-2 text-sm text-white/80">
                45 000 FCFA (15 000 FCFA / mois) · Inscription : 5 000 FCFA · 2 séances de 3 h / semaine.
              </p>
            </div>
            <Link
              to={ROUTES.MICODE_INSCRIPTION}
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#191970] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
            >
              S’inscrire maintenant
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
