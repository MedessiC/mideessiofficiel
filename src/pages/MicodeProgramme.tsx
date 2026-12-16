import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowLeft, Check, Download } from 'lucide-react';
import SEO from '../components/SEO';
import AppleImage from '../components/AppleImage';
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
const RINGS = Array.from({ length: 9 }, (_, i) => i);
const LAST_INDEX = CHAPTERS.length - 1;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function StaticCalendar2D({
  ch,
  chapterIndex,
  onJump,
}: {
  ch: ProgrammeChapter;
  chapterIndex: number;
  onJump: (idx: number) => void;
}) {
  return (
    <div className="flex flex-col items-center">
      <div className="m2d-wrap is-desktop">
        <div className="m2d-stack-2" aria-hidden="true" />
        <div className="m2d-stack-1" aria-hidden="true" />

        <div className="m2d-card">
          <div className="m2d-rings" aria-hidden="true">
            {RINGS.map((r) => (
              <span key={r} className="m2d-ring" />
            ))}
          </div>

          <div className="m2d-header" style={{ backgroundColor: ch.headerBg }}>
            <div className="m2d-holes" aria-hidden="true">
              {RINGS.map((r) => (
                <span key={r} className="m2d-hole" />
              ))}
            </div>
            <div className="m2d-head-meta" style={{ color: ch.headerText }}>
              <span>{ch.badge} · {ch.subLabel}</span>
              <span>{ch.tagRight}</span>
            </div>
          </div>

          <div className="m2d-static-body" style={{ backgroundColor: ch.sheetBg }}>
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
        </div>
      </div>

      {/* Navigation directe entre les 4 chapitres */}
      <div className="mt-6 flex items-center gap-1.5 rounded-full bg-white/94 border border-[#E2E8F0] p-1 shadow-[0_6px_18px_rgba(15,23,42,0.04)]">
        {CHAPTERS.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onJump(idx)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              chapterIndex === idx
                ? 'bg-[#191970] text-white'
                : 'text-[#475569] hover:text-[#191970]'
            }`}
          >
            {item.badge === 'STAGE' ? 'Stage' : `Mois ${idx + 1}`}
          </button>
        ))}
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
      <div className="m2d-stack-2" aria-hidden="true" />
      <div className="m2d-stack-1" aria-hidden="true" />

      <div className="m2d-card">
        <div className="m2d-rings" aria-hidden="true">
          {RINGS.map((r) => (
            <span key={r} className="m2d-ring" />
          ))}
        </div>

        <div className="m2d-header" style={{ backgroundColor: active.headerBg }}>
          <div className="m2d-holes" aria-hidden="true">
            {RINGS.map((r) => (
              <span key={r} className="m2d-hole" />
            ))}
          </div>
          <div className="m2d-head-meta" style={{ color: active.headerText }}>
            <span>{active.badge} · {active.subLabel}</span>
            <span>{active.tagRight}</span>
          </div>
        </div>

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
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 900px)').matches : false,
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([null, null, null, null]);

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

  // Zero scroll listener on desktop! On mobile, update only when crossing between months.
  useEffect(() => {
    if (!isMobile) return;
    let lastActive = -1;

    const updateFromScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const vh = Math.max(1, window.innerHeight);
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - (vh - 64));
      const p = clamp(((64 - rect.top) / scrollable) * LAST_INDEX, 0, LAST_INDEX);
      const rounded = clamp(Math.round(p), 0, LAST_INDEX);
      if (rounded !== lastActive) {
        lastActive = rounded;
        setActiveIndex(rounded);
      }
    };

    updateFromScroll();
    window.addEventListener('scroll', updateFromScroll, { passive: true });
    window.addEventListener('resize', updateFromScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateFromScroll);
      window.removeEventListener('resize', updateFromScroll);
    };
  }, [isMobile]);

  const scrollToChapter = (idx: number) => {
    const safeIdx = clamp(idx, 0, LAST_INDEX);
    if (isMobile) {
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

        /* Pure GPU centered MICODE wordmark tilt (one-shot) */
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

        /* ── CLEAN 2D DESK-PAD CALENDAR (desktop & mobile — ZERO 3D, ZERO SVG noise, ZERO scroll lag!) ── */
        .m2d-wrap {
          position: relative;
          width: 100%;
          max-width: 316px;
          margin: 0 auto;
          padding-top: 8px;
          padding-bottom: 10px;
          user-select: none;
          -webkit-tap-highlight-color: transparent;
          cursor: pointer;
        }
        .m2d-wrap.is-desktop {
          max-width: 376px;
          padding-top: 10px;
          padding-bottom: 12px;
          cursor: default;
        }
        .m2d-stack-1,
        .m2d-stack-2 {
          position: absolute;
          border-radius: 14px;
          pointer-events: none;
        }
        .m2d-stack-1 {
          left: 6px;
          right: 6px;
          bottom: 5px;
          height: 24px;
          background: #F1EEE8;
          border: 1px solid rgba(15, 23, 42, 0.06);
        }
        .m2d-stack-2 {
          left: 12px;
          right: 12px;
          bottom: 0;
          height: 24px;
          background: #E6E1D7;
          border: 1px solid rgba(15, 23, 42, 0.05);
        }
        .m2d-card {
          position: relative;
          z-index: 2;
          border-radius: 14px;
          background: #FCFBF8;
          border: 1px solid rgba(15, 23, 42, 0.08);
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.08);
        }
        .m2d-wrap.is-desktop .m2d-card {
          box-shadow: 0 22px 48px rgba(15, 23, 42, 0.08);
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
        .m2d-wrap.is-desktop .m2d-rings {
          top: -10px;
          left: 24px;
          right: 24px;
        }
        .m2d-ring {
          width: 6px;
          height: 18px;
          border-radius: 999px;
          background: linear-gradient(90deg, #64748B 0%, #E2E8F0 40%, #FFFFFF 60%, #94A3B8 100%);
          box-shadow: 0 2px 4px rgba(15, 23, 42, 0.2);
        }
        .m2d-wrap.is-desktop .m2d-ring {
          width: 7px;
          height: 22px;
        }
        .m2d-header {
          position: relative;
          height: 48px;
          border-radius: 13px 13px 0 0;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 0 16px 8px;
          transition: background-color 280ms ease;
        }
        .m2d-wrap.is-desktop .m2d-header {
          height: 58px;
          padding: 0 22px 10px;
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
        .m2d-wrap.is-desktop .m2d-holes {
          top: 9px;
          left: 22px;
          right: 22px;
        }
        .m2d-hole {
          width: 9px;
          height: 9px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.78);
        }
        .m2d-wrap.is-desktop .m2d-hole {
          width: 11px;
          height: 11px;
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
        .m2d-wrap.is-desktop .m2d-head-meta {
          font-size: 10px;
        }
        .m2d-static-body {
          padding: 20px 22px 22px;
          border-radius: 0 0 13px 13px;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .m2d-body-stage {
          position: relative;
          height: 196px;
          overflow: hidden;
          border-radius: 0 0 13px 13px;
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
        .m2d-wrap.is-desktop .m2d-bignum {
          font-size: 56px;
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
        .m2d-wrap.is-desktop .m2d-short {
          font-size: 15px;
        }
        .m2d-org {
          margin: 2px 0 0;
          font-size: 8.5px;
          font-weight: 600;
          letter-spacing: 0.14em;
          color: #94A3B8;
        }
        .m2d-wrap.is-desktop .m2d-org {
          font-size: 9.5px;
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
        .m2d-wrap.is-desktop .m2d-week-labels {
          gap: 6px;
          font-size: 9.5px;
        }
        .m2d-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 4px;
        }
        .m2d-wrap.is-desktop .m2d-grid {
          gap: 6px;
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
        .m2d-wrap.is-desktop .m2d-day {
          height: 26px;
          border-radius: 6px;
          font-size: 11px;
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
            1. HERO CENTRÉ : GRAND TITRE MICODE + DESCRIPTION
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

            <a
              href="/programme-micode.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] underline decoration-[#CBD5E1] underline-offset-4 hover:text-[#191970] hover:decoration-[#191970] transition-colors"
            >
              <Download size={15} />
              Télécharger le programme (PDF · 5 pages)
            </a>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            2. PROGRAMME : CALENDRIERS 2D DIRECTS (0 EFFET 3D, 0 LAG)
            ═══════════════════════════════════════════════ */}
        {isMobile ? (
          <div ref={trackRef} className="relative" style={{ height: '280svh' }}>
            <div
              className="sticky top-[64px] h-[calc(100svh-64px)] overflow-hidden transition-colors duration-300 flex flex-col justify-start px-5 pt-5 pb-6"
              style={{ background: activeChapter.sectionBg }}
            >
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

              <div className="mt-4 shrink-0">
                <Calendar2DMobile
                  activeIndex={activeIndex}
                  onSelect={(idx) => scrollToChapter(idx)}
                />
              </div>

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
          <div>
            {CHAPTERS.map((ch, idx) => {
              const isCalRight = idx % 2 === 1;
              const calNode = (
                <StaticCalendar2D
                  ch={ch}
                  chapterIndex={idx}
                  onJump={scrollToChapter}
                />
              );

              const textNode = (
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
                      <p className="mt-0.5 text-[13.5px] leading-snug text-[#334155]">
                        {ch.deliverable}
                      </p>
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
              );

              return (
                <section
                  key={ch.id}
                  id={ch.id}
                  ref={(el) => {
                    chapterRefs.current[idx] = el;
                  }}
                  className="min-h-[calc(100svh-64px)] scroll-mt-[64px] flex items-center"
                  style={{ background: ch.sectionBg }}
                >
                  <div
                    className={`mx-auto w-full max-w-[1180px] px-6 lg:px-12 grid gap-14 py-10 items-center ${
                      isCalRight
                        ? 'grid-cols-[minmax(0,1fr)_420px]'
                        : 'grid-cols-[420px_minmax(0,1fr)]'
                    }`}
                  >
                    {isCalRight ? (
                      <>
                        {textNode}
                        {calNode}
                      </>
                    ) : (
                      <>
                        {calNode}
                        {textNode}
                      </>
                    )}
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
                  <AppleImage
                    src="/micode-device-mobile.webp"
                    alt="Cohorte Mobile — smartphone"
                    className="h-full w-auto object-contain mix-blend-multiply"
                    offsetY={12}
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
                  <AppleImage
                    src="/micode-device-pc.webp"
                    alt="Cohorte Ordi — ordinateur"
                    className="max-h-full w-full object-contain mix-blend-multiply"
                    offsetY={12}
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
                Inscriptions jusqu’au 31 décembre 2026 à 23h59 · Début : mardi 5 janvier 2027
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">
                Prêt à rejoindre MICODE ?
              </h2>
              <p className="mt-2 text-sm text-white/80">
                45 000 FCFA (15 000 FCFA / mois) · Inscription : 5 000 FCFA · 2 séances de 3 h / semaine.
              </p>
            </div>
            <div className="flex flex-col items-start sm:items-center gap-2.5 shrink-0">
              <Link
                to={ROUTES.MICODE_INSCRIPTION}
                className="inline-flex shrink-0 items-center justify-center rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#191970] hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                S’inscrire maintenant
              </Link>
              <a
                href="/programme-micode.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-white/85 underline decoration-white/40 underline-offset-4 hover:text-white hover:decoration-white transition-colors"
              >
                <Download size={13} />
                Télécharger le PDF
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
