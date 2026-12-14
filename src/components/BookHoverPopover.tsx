import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { type BookChapter } from '../utils/bookMeta';

export interface BookHoverItem {
  id: string;
  slug?: string;
  title: string;
  category: string;
  statusLabel: string;
  description: string;
  coverImage?: string;
  backCoverImage?: string;
  chapters?: BookChapter[];
  available: boolean;
  isNew?: boolean;
  pages?: number;
  chaptersCount?: number;
  level?: string;
  author?: string;
  colorA: string;
  colorB: string;
}

interface BookHoverPopoverProps {
  item: BookHoverItem | null;
  anchorRect: DOMRect | null;
  seq: number;
  onPopoverMouseEnter?: () => void;
  onPopoverMouseLeave?: () => void;
  onActionNavigate?: () => void;
}

function truncateCleanly(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced)
    .replace(/[\s,;:\-]+$/u, '')
    .trim();
  return `${base}…`;
}

/**
 * Fenêtre contextuelle sobre au survol prolongé (≥ 2 s) d'un livre :
 * - Reste ouverte quand l'utilisateur passe sa souris dessus
 * - À gauche : livre au-dessus d'un piédestal 3D (ouverture -> effeuillement bref -> fermeture -> tour lent à 360° -> pose sur le piédestal)
 * - À droite : détails sobres bien alignés verticalement sans badges ni cadres internes
 */
export default function BookHoverPopover({
  item,
  anchorRect,
  seq,
  onPopoverMouseEnter,
  onPopoverMouseLeave,
  onActionNavigate,
}: BookHoverPopoverProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  const shortDesc = useMemo(
    () => (item ? truncateCleanly(item.description || '', 136) : ''),
    [item]
  );

  // Révélation progressive fluide synchronisée avec l'ouverture
  useEffect(() => {
    if (!item) {
      setElapsedMs(0);
      return;
    }

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setElapsedMs(1600);
      return;
    }

    setElapsedMs(0);
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      setElapsedMs(elapsed);
      if (elapsed < 1350) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [item, seq]);

  if (!item || !anchorRect || typeof document === 'undefined') {
    return null;
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const popW = Math.min(478, vw - 32);
  const popH = 212;
  const gap = 12;

  let left = anchorRect.right + gap;
  let slideSide: 'right' | 'left' | 'vertical' = 'right';

  if (left + popW > vw - 16) {
    const leftCandidate = anchorRect.left - gap - popW;
    if (leftCandidate >= 16) {
      left = leftCandidate;
      slideSide = 'left';
    } else {
      left = Math.max(
        16,
        Math.min(vw - popW - 16, anchorRect.left + anchorRect.width / 2 - popW / 2)
      );
      slideSide = 'vertical';
    }
  }

  let top = anchorRect.top + anchorRect.height / 2 - popH / 2;
  if (slideSide === 'vertical') {
    const aboveTop = anchorRect.top - popH - 12;
    top = aboveTop >= 16 ? aboveTop : Math.min(vh - popH - 16, anchorRect.bottom + 12);
  } else {
    top = Math.max(16, Math.min(vh - popH - 16, top));
  }

  const titleProgress = Math.max(0, Math.min(1, (elapsedMs - 200) / 340));
  const descProgress = Math.max(0, Math.min(1, (elapsedMs - 480) / 680));
  const visibleTitle = item.title.slice(0, Math.ceil(titleProgress * item.title.length));
  const visibleDesc = shortDesc.slice(0, Math.ceil(descProgress * shortDesc.length));
  const metaVisible = elapsedMs >= 1020;

  const bookW = 72;
  const bookH = 108;
  const bookDepth = 13;
  const halfDepth = bookDepth / 2;
  const overhang = 2.5;
  const spineShortTitle =
    item.title.length > 18 ? `${item.title.slice(0, 16)}…` : item.title;

  const metaParts = item.available
    ? [
        item.pages ? `${item.pages} pages` : null,
        item.chaptersCount ? `${item.chaptersCount} chapitres` : null,
        !item.pages && !item.chaptersCount ? item.author || 'MIDEESSI Learn' : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : 'À paraître';

  const visibleChapters = (item.chapters || []).slice(0, 7);

  return createPortal(
    <div
      key={seq}
      role="dialog"
      aria-label={`Aperçu de ${item.title}`}
      onMouseEnter={onPopoverMouseEnter}
      onMouseLeave={onPopoverMouseLeave}
      className={`bcpv-card bcpv-enter-${slideSide}`}
      style={{
        left,
        top,
        width: popW,
        minHeight: popH,
      }}
    >
      <style>{`
        @keyframes bcpvCardInRight {
          0% { opacity: 0; transform: translate3d(-10px, 0, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes bcpvCardInLeft {
          0% { opacity: 0; transform: translate3d(10px, 0, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes bcpvCardInVertical {
          0% { opacity: 0; transform: translate3d(0, 8px, 0) scale(0.97); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }

        /* Chorégraphie au-dessus du piédestal (5200ms, sans boucle, sans traversée) :
           0 -> 13%   : décolle légèrement et s'ouvre au-dessus du piédestal
           13% -> 49% : reste ouvert pendant l'effeuillement et le texte
           49% -> 61% : se referme proprement en lévitation au-dessus du centre du piédestal
           61% -> 91% : tour lent complet à 360° au-dessus du piédestal sans l'effleurer
           91% -> 100%: descend doucement se poser sur le piédestal puis s'immobilise */
        @keyframes bcpvChoreoOnPedestal {
          0% {
            opacity: 0;
            transform: translate3d(0px, -10px, 6px) rotateX(6deg) rotateY(14deg) scale(0.96);
          }
          5% {
            opacity: 1;
            transform: translate3d(8px, -12px, 8px) rotateX(10deg) rotateY(4deg) scale(1);
          }
          13% {
            transform: translate3d(26px, -13px, 10px) rotateX(13deg) rotateY(-8deg) scale(1);
          }
          49% {
            transform: translate3d(26px, -13px, 10px) rotateX(13deg) rotateY(-8deg) scale(1);
          }
          61% {
            transform: translate3d(0px, -15px, 6px) rotateX(8deg) rotateY(0deg) scale(1);
          }
          71% {
            transform: translate3d(0px, -15px, 8px) rotateX(7deg) rotateY(115deg) scale(1);
          }
          81% {
            transform: translate3d(0px, -14px, 8px) rotateX(6deg) rotateY(230deg) scale(1);
          }
          91% {
            transform: translate3d(0px, -10px, 4px) rotateX(8deg) rotateY(360deg) scale(1);
          }
          97% {
            transform: translate3d(0px, 1px, 0px) rotateX(8deg) rotateY(374deg) scale(1);
          }
          100% {
            opacity: 1;
            transform: translate3d(0px, 0px, 0px) rotateX(8deg) rotateY(374deg) scale(1);
          }
        }

        @keyframes bcpvCoverSwingOnce {
          0%, 4% { transform: rotateY(0deg); }
          14%, 49% { transform: rotateY(-142deg); }
          60%, 100% { transform: rotateY(0deg); }
        }

        @keyframes bcpvLeafTurnOnce1 {
          0%, 14% { transform: rotateY(0deg); }
          20% { transform: rotateY(-68deg); }
          25%, 47% { transform: rotateY(-136deg); }
          57%, 100% { transform: rotateY(0deg); }
        }
        @keyframes bcpvLeafTurnOnce2 {
          0%, 21% { transform: rotateY(0deg); }
          27% { transform: rotateY(-68deg); }
          32%, 48% { transform: rotateY(-133deg); }
          58%, 100% { transform: rotateY(0deg); }
        }
        @keyframes bcpvLeafTurnOnce3 {
          0%, 28% { transform: rotateY(0deg); }
          34% { transform: rotateY(-68deg); }
          39%, 49% { transform: rotateY(-130deg); }
          59%, 100% { transform: rotateY(0deg); }
        }

        /* Ombre de contact sur la face supérieure du piédestal : diffuse en vol, nette quand posé */
        @keyframes bcpvPedestalContactAo {
          0% { opacity: 0.25; transform: scaleX(0.75); }
          14%, 49% { opacity: 0.38; transform: translateX(6px) scaleX(1.1); }
          61%, 88% { opacity: 0.28; transform: scaleX(0.8); }
          96%, 100% { opacity: 0.9; transform: scaleX(1); }
        }

        .bcpv-card {
          position: fixed;
          z-index: 9999;
          pointer-events: auto;
          display: flex;
          flex-direction: row;
          align-items: center;
          border-radius: 16px;
          background-color: #FFFFFF;
          border: 1px solid rgba(15, 23, 42, 0.08);
          box-shadow:
            0 24px 52px -18px rgba(15, 23, 42, 0.18),
            0 4px 14px -4px rgba(15, 23, 42, 0.06);
          overflow: visible;
          font-family: Poppins, sans-serif;
        }

        .bcpv-enter-right {
          animation: bcpvCardInRight 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .bcpv-enter-left {
          animation: bcpvCardInLeft 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .bcpv-enter-vertical {
          animation: bcpvCardInVertical 200ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }

        .bcpv-stage-open {
          position: relative;
          width: 196px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          perspective: 1100px;
          padding: 24px 12px 18px 16px;
        }

        .bcpv-book-assembly {
          position: relative;
          z-index: 20;
          transform-style: preserve-3d;
          transform-origin: center bottom;
          animation: bcpvChoreoOnPedestal 5200ms cubic-bezier(0.25, 0.9, 0.32, 1) forwards;
          will-change: transform;
        }

        /* Piédestal 3D sobre directement sous le livre */
        .bcpv-pedestal {
          position: relative;
          z-index: 10;
          width: 106px;
          margin-top: -6px;
          pointer-events: none;
        }

        .bcpv-pedestal-top {
          position: relative;
          height: 12px;
          width: 100%;
          clip-path: polygon(8% 0%, 92% 0%, 100% 100%, 0% 100%);
          background: linear-gradient(180deg, #DDE4F0 0%, #F4F7FB 68%, #FFFFFF 100%);
        }

        .bcpv-pedestal-contact-ao {
          position: absolute;
          left: 16%;
          right: 16%;
          top: 3px;
          height: 5px;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.45) 0%, rgba(15, 23, 42, 0) 80%);
          filter: blur(2px);
          animation: bcpvPedestalContactAo 5200ms cubic-bezier(0.25, 0.9, 0.32, 1) forwards;
        }

        .bcpv-pedestal-face {
          height: 11px;
          width: 100%;
          border-radius: 2px 2px 3px 3px;
          background: linear-gradient(180deg, #FFFFFF 0%, #EEF2F8 58%, #DDE4F0 100%);
          border-top: 1px solid #FFFFFF;
          border-bottom: 1.5px solid #C5CFE0;
          box-shadow: 0 6px 12px -4px rgba(15, 23, 42, 0.22);
        }

        .bcpv-pedestal-floor {
          height: 8px;
          width: 90%;
          margin: -2px auto 0;
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.24) 0%, rgba(15, 23, 42, 0) 80%);
          filter: blur(3px);
        }

        .bcpv-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .bcpv-front-hinge {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
        }

        .bcpv-front-leaf {
          position: absolute;
          inset: 0;
          transform-origin: left center;
          transform-style: preserve-3d;
          animation: bcpvCoverSwingOnce 5200ms cubic-bezier(0.25, 0.9, 0.32, 1) forwards;
          will-change: transform;
        }

        .bcpv-turn-leaf {
          position: absolute;
          inset: 0;
          transform-origin: left center;
          transform-style: preserve-3d;
          will-change: transform;
        }

        .bcpv-turn-leaf-1 {
          animation: bcpvLeafTurnOnce1 5200ms cubic-bezier(0.28, 0.85, 0.35, 1) forwards;
        }
        .bcpv-turn-leaf-2 {
          animation: bcpvLeafTurnOnce2 5200ms cubic-bezier(0.28, 0.85, 0.35, 1) forwards;
        }
        .bcpv-turn-leaf-3 {
          animation: bcpvLeafTurnOnce3 5200ms cubic-bezier(0.28, 0.85, 0.35, 1) forwards;
        }

        .bcpv-paper-front {
          width: 100%;
          height: 100%;
          border-radius: 0 2px 2px 0;
          background:
            linear-gradient(90deg,
              rgba(15, 23, 42, 0.22) 0%,
              rgba(15, 23, 42, 0.06) 9%,
              rgba(255, 255, 255, 0.45) 18%,
              rgba(250, 248, 243, 0) 32%
            ),
            #FAF8F3;
          border-right: 1px solid #DFD9CA;
          padding: 10px 8px 10px 11px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .bcpv-paper-back {
          width: 100%;
          height: 100%;
          border-radius: 2px 0 0 2px;
          background:
            linear-gradient(270deg,
              rgba(15, 23, 42, 0.22) 0%,
              rgba(15, 23, 42, 0.06) 9%,
              rgba(255, 255, 255, 0.35) 18%,
              rgba(250, 248, 243, 0) 32%
            ),
            #F7F4EC;
          border-left: 1px solid #DFD9CA;
          padding: 10px 11px 10px 8px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .bcpv-ink-line {
          height: 1.5px;
          border-radius: 1px;
          background: rgba(30, 41, 59, 0.16);
        }

        .bcpv-ink-heading {
          height: 2px;
          width: 44%;
          border-radius: 1px;
          background: rgba(25, 25, 112, 0.48);
          margin-bottom: 8px;
        }

        .bcpv-endpaper-left {
          transform: rotateY(180deg) translateZ(0.45px);
          background:
            linear-gradient(270deg,
              rgba(15, 23, 42, 0.2) 0%,
              rgba(15, 23, 42, 0.04) 10%,
              rgba(250, 247, 240, 0) 24%
            ),
            #F4F0E6;
          border-radius: 3px 0 0 3px;
          padding: 12px 10px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .bcpv-sober-details {
          flex: 1;
          min-width: 0;
          min-height: 150px;
          padding: 20px 24px 20px 6px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
        }

        .bcpv-sober-title {
          font-size: 15px;
          font-weight: 700;
          line-height: 1.32;
          color: #191970;
          margin: 0 0 8px;
          min-height: 40px;
        }

        .bcpv-sober-desc {
          font-size: 12px;
          line-height: 1.55;
          color: #475569;
          margin: 0;
          min-height: 56px;
        }

        .bcpv-sober-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 6px;
          font-size: 11px;
          transition: opacity 220ms ease;
        }

        .bcpv-sober-link {
          color: #191970;
          font-weight: 700;
          flex-shrink: 0;
          text-decoration: none;
        }

        .bcpv-sober-link:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        @media (prefers-reduced-motion: reduce) {
          .bcpv-card, .bcpv-book-assembly, .bcpv-front-leaf, .bcpv-turn-leaf, .bcpv-pedestal-contact-ao {
            animation: none !important;
          }
          .bcpv-book-assembly {
            transform: translate3d(0px, 0px, 0px) rotateX(8deg) rotateY(14deg);
          }
        }
      `}</style>

      {/* Gauche : Livre 3D + piédestal carré où le livre vient se poser à la fin */}
      <div className="bcpv-stage-open" aria-hidden="true">
        <div
          className="bcpv-book-assembly"
          style={{ width: bookW, height: bookH }}
        >
          {/* 4e de couverture réelle visible pendant le tour lent à 360° */}
          <div
            className="bcpv-face overflow-hidden bg-[#191970]"
            style={{
              borderRadius: '3px 0 0 3px',
              transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
              boxShadow: '0 2px 6px rgba(15, 23, 42, 0.18)',
            }}
          >
            {item.backCoverImage ? (
              <img
                src={item.backCoverImage}
                alt=""
                loading="eager"
                decoding="sync"
                className="block w-full h-full object-cover"
              />
            ) : (
              <div
                className="w-full h-full p-2.5 flex flex-col justify-between text-[#FAFAFA]"
                style={{
                  background: `linear-gradient(155deg, ${item.colorA} 0%, ${item.colorB} 100%)`,
                }}
              >
                <span style={{ fontSize: 7, fontWeight: 700, color: '#FFD700', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                  MIDEESSI Learn
                </span>
                <span style={{ fontSize: 8.5, fontWeight: 600, lineHeight: 1.25 }}>
                  {item.title}
                </span>
                <span style={{ fontSize: 7, color: '#E2E8F0' }}>mideessi.com</span>
              </div>
            )}
          </div>

          {/* Dos relié gauche */}
          <div
            className="bcpv-face flex items-center justify-center bg-[#191970]"
            style={{
              width: bookDepth,
              left: -halfDepth,
              right: 'auto',
              transform: 'rotateY(-90deg)',
              boxShadow: 'inset 0 0 5px rgba(0, 0, 0, 0.35)',
            }}
          >
            <span
              className="font-bold text-[#FFD700] whitespace-nowrap"
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '7.5px',
                letterSpacing: '0.06em',
              }}
            >
              {spineShortTitle}
            </span>
          </div>

          {/* Tranches papier en retrait de 2.5px sous la couverture rigide */}
          <div
            className="bcpv-face"
            style={{
              width: bookDepth - 2,
              top: overhang,
              bottom: overhang,
              left: 'auto',
              right: -(halfDepth - 1 - overhang),
              transform: 'rotateY(90deg)',
              background: 'linear-gradient(90deg, #ECE7DA, #FAF7F0, #E8E2D2)',
              borderTop: '1px solid #D5CFBF',
              borderBottom: '1px solid #D5CFBF',
            }}
          />
          <div
            className="bcpv-face"
            style={{
              height: bookDepth - 2,
              left: 2,
              right: overhang,
              top: -(halfDepth - 1 - overhang),
              bottom: 'auto',
              transform: 'rotateX(90deg)',
              backgroundColor: '#F0ECE1',
              border: '1px solid #D5CFBF',
            }}
          />
          <div
            className="bcpv-face"
            style={{
              height: bookDepth - 2,
              left: 2,
              right: overhang,
              top: 'auto',
              bottom: -(halfDepth - 1 - overhang),
              transform: 'rotateX(-90deg)',
              backgroundColor: '#E6E1D3',
              border: '1px solid #D5CFBF',
            }}
          />

          {/* Page intérieure de base sur la pile de droite (Sommaire réel si chapitres présents) */}
          <div
            className="bcpv-face overflow-hidden"
            style={{
              top: overhang,
              bottom: overhang,
              left: 1,
              right: overhang,
              transform: `translateZ(${halfDepth - 1.1}px)`,
              borderRadius: '0 2px 2px 0',
            }}
          >
            <div className="bcpv-paper-front">
              {visibleChapters.length > 0 ? (
                <>
                  <div>
                    <div
                      style={{
                        fontSize: 5.5,
                        fontWeight: 800,
                        letterSpacing: '0.08em',
                        color: '#191970',
                        borderBottom: '1px solid #EAB308',
                        paddingBottom: 2,
                        marginBottom: 4,
                      }}
                    >
                      SOMMAIRE
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {visibleChapters.map((ch) => (
                        <div
                          key={ch.num}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 4,
                            fontSize: 4.5,
                            lineHeight: 1.2,
                            color: '#334155',
                          }}
                        >
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {ch.num}. {ch.title}
                          </span>
                          {ch.page && (
                            <span style={{ color: '#191970', fontWeight: 700, flexShrink: 0 }}>
                              {ch.page}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                  <span style={{ fontSize: 5, color: 'rgba(25, 25, 112, 0.55)', fontWeight: 600 }}>
                    3
                  </span>
                </>
              ) : (
                <>
                  <div>
                    <div className="bcpv-ink-heading" />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="bcpv-ink-line" style={{ width: '94%' }} />
                      <div className="bcpv-ink-line" style={{ width: '82%' }} />
                      <div className="bcpv-ink-line" style={{ width: '89%' }} />
                      <div className="bcpv-ink-line" style={{ width: '76%' }} />
                      <div className="bcpv-ink-line" style={{ width: '90%' }} />
                      <div className="bcpv-ink-line" style={{ width: '66%' }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 6, color: 'rgba(71, 85, 105, 0.55)', alignSelf: 'flex-end' }}>
                    3
                  </span>
                </>
              )}
            </div>
          </div>

          {/* 3 feuilles réalistes tournées une fois puis repliées avant la fermeture */}
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              style={{
                position: 'absolute',
                top: overhang,
                bottom: overhang,
                left: 1,
                right: overhang,
                transform: `translateZ(${halfDepth - 0.8 + n * 0.08}px)`,
                transformStyle: 'preserve-3d',
              }}
            >
              <div className={`bcpv-turn-leaf bcpv-turn-leaf-${n}`}>
                <div className="bcpv-face bcpv-paper-front" style={{ transform: 'translateZ(0.15px)' }}>
                  <div>
                    <div className="bcpv-ink-heading" />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="bcpv-ink-line" style={{ width: '94%' }} />
                      <div className="bcpv-ink-line" style={{ width: '82%' }} />
                      <div className="bcpv-ink-line" style={{ width: '89%' }} />
                      <div className="bcpv-ink-line" style={{ width: '76%' }} />
                      <div className="bcpv-ink-line" style={{ width: '90%' }} />
                      <div className="bcpv-ink-line" style={{ width: '66%' }} />
                      <div className="bcpv-ink-line" style={{ width: '85%' }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 6, color: 'rgba(71, 85, 105, 0.55)', alignSelf: 'flex-end' }}>
                    {n * 6}
                  </span>
                </div>

                <div className="bcpv-face bcpv-paper-back" style={{ transform: 'rotateY(180deg) translateZ(0.15px)' }}>
                  <div>
                    <div className="bcpv-ink-heading" style={{ width: '36%' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div className="bcpv-ink-line" style={{ width: '88%' }} />
                      <div className="bcpv-ink-line" style={{ width: '94%' }} />
                      <div className="bcpv-ink-line" style={{ width: '78%' }} />
                      <div className="bcpv-ink-line" style={{ width: '84%' }} />
                      <div className="bcpv-ink-line" style={{ width: '70%' }} />
                      <div className="bcpv-ink-line" style={{ width: '90%' }} />
                    </div>
                  </div>
                  <span style={{ fontSize: 6, color: 'rgba(71, 85, 105, 0.55)' }}>
                    {n * 6 + 1}
                  </span>
                </div>
              </div>
            </div>
          ))}

          {/* Couverture avant articulée */}
          <div
            className="bcpv-front-hinge"
            style={{ transform: `translateZ(${halfDepth}px)` }}
          >
            <div className="bcpv-front-leaf">
              <div
                className="bcpv-face overflow-hidden"
                style={{
                  borderRadius: '0 3px 3px 0',
                  transform: 'translateZ(0.45px)',
                  boxShadow: 'inset 2.5px 0 5px rgba(0, 0, 0, 0.22)',
                }}
              >
                {item.coverImage ? (
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="eager"
                    decoding="sync"
                    className="block w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full p-2.5 flex flex-col justify-between text-[#FAFAFA]"
                    style={{
                      background: `linear-gradient(145deg, ${item.colorA} 0%, ${item.colorB} 100%)`,
                    }}
                  >
                    <span style={{ fontSize: 7, fontWeight: 700, color: '#FFD700', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                      {item.category}
                    </span>
                    <span style={{ fontSize: 8.5, fontWeight: 700, lineHeight: 1.25 }}>
                      {item.title}
                    </span>
                    <span style={{ fontSize: 7, color: '#E2E8F0' }}>{item.statusLabel}</span>
                  </div>
                )}
              </div>

              {/* Garde intérieure crème sobre sans bordure */}
              <div className="bcpv-face bcpv-endpaper-left">
                <span style={{ fontSize: '6.5px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(25, 25, 112, 0.5)' }}>
                  MIDEESSI Learn
                </span>
                <div>
                  <div style={{ width: 18, height: 1.5, backgroundColor: '#C5920A', marginBottom: 4 }} />
                  <span style={{ fontSize: 7, color: 'rgba(30, 41, 59, 0.65)', lineHeight: 1.3, display: 'block' }}>
                    Édition 2026
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Piédestal 3D sur lequel le livre vient se poser à l'arrêt */}
        <div className="bcpv-pedestal">
          <div className="bcpv-pedestal-top">
            <div className="bcpv-pedestal-contact-ao" />
          </div>
          <div className="bcpv-pedestal-face" />
          <div className="bcpv-pedestal-floor" />
        </div>
      </div>

      {/* Droite : détails sobres bien alignés verticalement avec le livre + piédestal */}
      <div className="bcpv-sober-details">
        <div>
          <h3 className="bcpv-sober-title">{visibleTitle}</h3>
          <p className="bcpv-sober-desc">{visibleDesc}</p>
        </div>

        <div
          className="bcpv-sober-foot"
          style={{ opacity: metaVisible ? 1 : 0 }}
        >
          <span style={{ color: '#64748B', fontWeight: 500 }}>{metaParts}</span>
          {item.available && (
            <Link
              to={`/librairies/${item.slug || item.id}`}
              onClick={onActionNavigate}
              className="bcpv-sober-link"
            >
              Cliquer pour lire →
            </Link>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
