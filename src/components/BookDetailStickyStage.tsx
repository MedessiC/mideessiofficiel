import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import {
  type BookChapter,
  type BookRecord,
  DEFAULT_BOOK_PRICE,
  buildBookNarrative,
  normalizeBookCategory,
} from '../utils/bookMeta';

interface BookDetailStickyStageProps {
  book: BookRecord;
  chapters: BookChapter[];
  isDownloading: boolean;
  downloadProgress: number;
  downloadSuccess: boolean;
  promoCodeHint?: string;
  promoStatus?: {
    code: string;
    remaining: number;
    maxUses: number;
    isFree: boolean;
    exhausted: boolean;
  } | null;
  onBuyOrDownload: () => void;
}

/**
 * Présentation fluide en défilement normal (sans sticky ni déplacement 3D au scroll) :
 * - Section 1 (Verre glacé) : livre fermé avec une seule rotation d'entrée 360° puis arrêt net + CTA unique Acheter
 * - Section 2 (Crème dorée) : aperçu fixe du livre ouvert (Avant-propos / Sommaire) + liste des chapitres
 */
export default function BookDetailStickyStage({
  book,
  chapters,
  isDownloading,
  downloadProgress,
  downloadSuccess,
  promoCodeHint,
  promoStatus,
  onBuyOrDownload,
}: BookDetailStickyStageProps) {
  const narrative = useMemo(() => buildBookNarrative(book, chapters), [book, chapters]);
  const categoryLabel = normalizeBookCategory(book.category);

  const numericPrice = Number(book.price);
  const effectivePrice =
    !Number.isNaN(numericPrice) && numericPrice > 0
      ? numericPrice
      : DEFAULT_BOOK_PRICE;
  const priceLabel = `${effectivePrice.toLocaleString('fr-FR')} F`;

  const spineTitle = book.title.length > 26 ? `${book.title.slice(0, 24)}…` : book.title;
  const openPageChapters = chapters.slice(0, 9);
  const listChapters = chapters.slice(0, 8);

  const metaLine = [
    categoryLabel,
    book.pages ? `${book.pages} pages` : null,
    book.level || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const isActiveFreePromo = Boolean(
    promoStatus && promoStatus.isFree && !promoStatus.exhausted && promoStatus.remaining > 0,
  );
  const ctaLabel = isDownloading
    ? `${downloadProgress}%`
    : downloadSuccess
    ? 'Téléchargé ✓'
    : isActiveFreePromo && promoStatus
    ? `Gratuit · ${promoStatus.remaining} ${promoStatus.remaining > 1 ? 'restants' : 'restant'}`
    : promoCodeHint && !promoStatus?.exhausted
    ? `Débloquer avec ${promoCodeHint}`
    : `Acheter · ${priceLabel}`;

  const isPracticePack = book.slug === 'cybersecurite-les-bases-pour-pratiquer';
  const reassuranceLabel =
    isActiveFreePromo && promoStatus
      ? `Code ${promoStatus.code} actif · Repasse à ${priceLabel} après les ${promoStatus.maxUses} premiers`
      : promoStatus?.exhausted
      ? `Les ${promoStatus.maxUses} exemplaires offerts (${promoStatus.code}) ont été pris · Tarif : ${priceLabel}`
      : promoCodeHint
      ? `Code ${promoCodeHint} prêt à être utilisé à l’étape suivante`
      : isPracticePack
      ? 'Pack 2 en 1 : Tome 1 « Comprendre » offert · PDF immédiat'
      : 'PDF immédiat · Mobile Money ou code promo';

  const renderBuyButton = (btnId: string) => (
    <>
      {isPracticePack && !isActiveFreePromo && !promoCodeHint && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-bold text-emerald-800">
          Pack 2 en 1 · Tome 1 « Comprendre » offert ({priceLabel})
        </span>
      )}
      <button
        type="button"
        id={btnId}
        onClick={onBuyOrDownload}
        disabled={isDownloading}
        className="bds-btn-buy"
      >
        <Download className="w-4 h-4" />
        <span>{ctaLabel}</span>
      </button>
    </>
  );

  return (
    <div className="bds-root">
      <style>{`
        .bds-root {
          font-family: Poppins, sans-serif;
        }

        /* ── Section 1 : Hero Verre glacé (commence sous le header fixe 64px sans bande vide) ── */
        .bds-hero {
          position: relative;
          overflow: hidden;
          padding-top: 64px;
          background:
            radial-gradient(62% 72% at 26% 50%, rgba(99, 102, 241, 0.14) 0%, transparent 72%),
            radial-gradient(54% 60% at 84% 24%, rgba(14, 165, 233, 0.14) 0%, transparent 70%),
            linear-gradient(140deg, #EDF3FF 0%, #F7FAFF 52%, #EAEFFA 100%);
        }

        /* ── Section 2 : Sommaire Crème dorée ── */
        .bds-sommaire {
          position: relative;
          overflow: hidden;
          background:
            radial-gradient(62% 68% at 72% 48%, rgba(212, 161, 30, 0.14) 0%, transparent 72%),
            linear-gradient(160deg, #FCF8EE 0%, #FAF3E0 58%, #F4E9CC 100%);
        }

        .bds-frosted-sheen {
          position: absolute;
          inset: -25%;
          pointer-events: none;
          transform: rotate(-14deg);
          background: linear-gradient(
            90deg,
            transparent 22%,
            rgba(255, 255, 255, 0.55) 48%,
            rgba(255, 255, 255, 0.12) 66%,
            transparent 88%
          );
        }

        .bds-container {
          position: relative;
          z-index: 10;
          max-width: 1152px;
          margin: 0 auto;
          padding: 18px 20px 44px;
        }

        @media (min-width: 768px) {
          .bds-container {
            padding: 36px 36px 76px;
          }
          .bds-sommaire .bds-container {
            padding: 72px 36px 80px;
          }
        }

        .bds-back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 600;
          color: rgba(25, 25, 112, 0.78);
          transition: color 180ms ease;
          margin-bottom: 14px;
        }
        .bds-back-link:hover {
          color: #191970;
        }

        /* Grilles desktop / mobile */
        .bds-hero-grid {
          display: grid;
          grid-template-columns: 1fr;
          align-items: center;
          gap: 18px;
        }

        @media (min-width: 768px) {
          .bds-back-link {
            margin-bottom: 24px;
          }
          .bds-hero-grid {
            grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
            gap: 48px;
            min-height: 490px;
          }
        }

        .bds-sum-grid {
          display: grid;
          grid-template-columns: 1fr;
          align-items: center;
          gap: 28px;
        }

        @media (min-width: 768px) {
          .bds-sum-grid {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
            gap: 56px;
          }
        }

        .bds-mobile-head {
          text-align: center;
        }
        .bds-desktop-head {
          display: none;
        }
        @media (min-width: 768px) {
          .bds-mobile-head {
            display: none;
          }
          .bds-desktop-head {
            display: block;
          }
        }

        .bds-kicker {
          font-size: 12px;
          font-weight: 600;
          color: rgba(25, 25, 112, 0.68);
          margin: 0 0 6px;
        }

        .bds-hero-title {
          font-size: clamp(28px, 5vw, 52px);
          font-weight: 700;
          line-height: 1.07;
          letter-spacing: -0.03em;
          color: #191970;
          margin: 0;
        }

        .bds-body-copy {
          display: flex;
          flex-direction: column;
          gap: 10px;
          font-size: 13.5px;
          line-height: 1.6;
          color: #334155;
        }
        @media (min-width: 768px) {
          .bds-body-copy {
            font-size: 14px;
          }
        }

        .bds-mobile-cta {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          width: 100%;
          margin-top: 10px;
        }
        .bds-cta-row {
          display: none;
          flex-direction: column;
          align-items: flex-start;
          justify-content: center;
          gap: 6px;
          padding-top: 6px;
        }
        .bds-cta-reassurance {
          margin: 0;
          font-size: 11.5px;
          font-weight: 500;
          color: rgba(25, 25, 112, 0.7);
          letter-spacing: 0.01em;
        }
        @media (min-width: 768px) {
          .bds-mobile-cta {
            display: none;
          }
          .bds-cta-row {
            display: flex;
          }
        }

        .bds-btn-buy {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 12px 28px;
          border-radius: 9999px;
          background-color: #191970;
          color: #FFD700;
          font-size: 14px;
          font-weight: 800;
          box-shadow: 0 12px 28px -10px rgba(25, 25, 112, 0.48);
          transition: background-color 180ms ease, transform 160ms ease;
        }
        .bds-btn-buy:hover {
          background-color: #141560;
        }
        .bds-btn-buy:active {
          transform: scale(0.98);
        }

        /* ── Livre 3D Hero : rotation unique à l'arrivée (1.25s), aucun suivi scroll ── */
        @keyframes bdsIntroSpinOnce {
          0% {
            transform: rotateX(4deg) rotateY(-14deg) rotateZ(0deg);
          }
          100% {
            transform: rotateX(6deg) rotateY(383deg) rotateZ(2.6deg);
          }
        }

        .bds-book-stage {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          perspective: 1500px;
          padding: 4px 0 6px;
        }

        .bds-book-3d {
          position: relative;
          width: 184px;
          height: 288px;
          transform-style: preserve-3d;
          transform: rotateX(6deg) rotateY(23deg) rotateZ(2.6deg);
          animation: bdsIntroSpinOnce 1250ms cubic-bezier(0.22, 1, 0.36, 1) 1 forwards;
        }

        @media (min-width: 768px) {
          .bds-book-stage {
            padding: 12px 0 18px;
          }
          .bds-book-3d {
            width: 244px;
            height: 381px;
          }
        }

        .bds-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .bds-book-shadow {
          width: 162px;
          height: 16px;
          margin-top: 10px;
          border-radius: 9999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.22) 0%, rgba(15, 23, 42, 0) 76%);
          filter: blur(7px);
          pointer-events: none;
        }
        @media (min-width: 768px) {
          .bds-book-shadow {
            width: 218px;
            height: 22px;
            margin-top: 16px;
          }
        }

        /* ── Livre ouvert statique (Section 2, pur 2D léger) ── */
        .bds-sum-kicker {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #B45309;
          margin: 0 0 6px;
        }

        .bds-sum-title {
          font-size: clamp(24px, 3.6vw, 36px);
          font-weight: 700;
          line-height: 1.1;
          letter-spacing: -0.015em;
          color: #191970;
          margin: 0;
        }

        .bds-sum-desc {
          font-size: 13.5px;
          line-height: 1.6;
          color: #475569;
          margin: 0;
        }

        .bds-chapters-list {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 9px 22px;
          padding-top: 4px;
          width: 100%;
        }
        @media (min-width: 640px) {
          .bds-chapters-list {
            grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          }
        }

        .bds-chapter-link {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 8px;
          width: 100%;
          min-width: 0;
          overflow: hidden;
          text-align: left;
          padding: 2px 0;
          font-size: 13px;
          color: #191970;
        }

        .bds-spread-wrap {
          display: flex;
          flex-direction: column;
          align-items: center;
        }

        .bds-spread {
          position: relative;
          display: grid;
          grid-template-columns: 1fr 1fr;
          width: 100%;
          max-width: 490px;
          aspect-ratio: 1.38 / 1;
          border-radius: 7px;
          overflow: hidden;
          border: 1px solid #DFD7C4;
          box-shadow:
            0 24px 48px -22px rgba(25, 25, 112, 0.28),
            0 6px 14px -8px rgba(15, 23, 42, 0.14);
          background: #FAF8F3;
        }

        .bds-page-left,
        .bds-page-right {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: clamp(14px, 2.8vw, 24px) clamp(12px, 2.4vw, 22px);
          min-width: 0;
          overflow: hidden;
        }

        .bds-page-left {
          background:
            linear-gradient(270deg, rgba(15, 23, 42, 0.16) 0%, rgba(247, 243, 234, 0) 20%),
            #F7F3EA;
          border-right: 1px solid rgba(15, 23, 42, 0.12);
        }

        .bds-page-right {
          background:
            linear-gradient(90deg, rgba(15, 23, 42, 0.18) 0%, rgba(255, 255, 255, 0.45) 14%, transparent 32%),
            #FAF8F3;
        }

        .bds-spread-shadow {
          width: 82%;
          max-width: 400px;
          height: 16px;
          margin-top: 10px;
          border-radius: 9999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.18) 0%, rgba(15, 23, 42, 0) 78%);
          filter: blur(7px);
          pointer-events: none;
        }

        @media (prefers-reduced-motion: reduce) {
          .bds-book-3d {
            animation: none !important;
            transform: rotateX(6deg) rotateY(23deg) rotateZ(2.6deg) !important;
          }
        }
      `}</style>

      {/* ── SECTION 1 : HERO (rotation unique 360° à l'arrivée) ── */}
      <section className="bds-hero" aria-label={`Présentation de ${book.title}`}>
        <div className="bds-frosted-sheen" aria-hidden="true" />

        <div className="bds-container">
          <Link to="/librairies" className="bds-back-link">
            <ArrowLeft className="w-4 h-4" />
            <span>Bibliothèque</span>
          </Link>

          <div className="bds-hero-grid">
            {/* Titre mobile centré au-dessus du livre */}
            <div className="bds-mobile-head">
              <p className="bds-kicker">{metaLine}</p>
              <h1 className="bds-hero-title">{book.title}</h1>
            </div>

            {/* Livre fermé avec rotation unique 360° */}
            <div className="bds-book-stage">
              <div className="bds-book-3d" style={{ ['--depth' as string]: '28px' }}>
                {/* Couverture avant */}
                <div
                  className="bds-face overflow-hidden bg-[#191970]"
                  style={{
                    borderRadius: '0 7px 7px 0',
                    transform: 'translateZ(14px)',
                    boxShadow: 'inset 4px 0 8px rgba(0, 0, 0, 0.22)',
                  }}
                >
                  {book.cover_image ? (
                    <img
                      src={book.cover_image}
                      alt={book.title}
                      loading="eager"
                      decoding="sync"
                      draggable={false}
                      className="block w-full h-full object-cover select-none"
                    />
                  ) : (
                    <div className="w-full h-full p-5 flex flex-col justify-between text-[#FAFAFA]">
                      <span className="text-xs font-bold uppercase text-[#FFD700]">{categoryLabel}</span>
                      <p className="text-base font-bold leading-snug">{book.title}</p>
                      <span className="text-xs text-white/75">{book.author || 'MIDEESSI Learn'}</span>
                    </div>
                  )}
                </div>

                {/* 4e de couverture */}
                <div
                  className="bds-face overflow-hidden bg-[#191970]"
                  style={{
                    borderRadius: '7px 0 0 7px',
                    transform: 'rotateY(180deg) translateZ(14px)',
                  }}
                >
                  {book.back_cover_image ? (
                    <img
                      src={book.back_cover_image}
                      alt=""
                      loading="eager"
                      decoding="async"
                      className="block w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full p-5 flex flex-col justify-between text-white">
                      <span className="text-xs font-bold uppercase text-[#FFD700]">MIDEESSI Learn</span>
                      <p className="text-sm font-semibold">{book.title}</p>
                      <span className="text-xs text-white/70">mideessi.com</span>
                    </div>
                  )}
                </div>

                {/* Dos relié gauche */}
                <div
                  className="bds-face flex items-center justify-center bg-[#141560]"
                  style={{
                    width: 28,
                    left: -14,
                    right: 'auto',
                    transform: 'rotateY(-90deg)',
                    boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <span
                    className="whitespace-nowrap text-[10px] font-bold tracking-[0.06em] text-[#FFD700]"
                    style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                  >
                    {spineTitle}
                  </span>
                </div>

                {/* Tranches papier */}
                <div
                  className="bds-face"
                  style={{
                    width: 24,
                    top: 4,
                    bottom: 4,
                    left: 'auto',
                    right: -10,
                    transform: 'rotateY(90deg)',
                    background:
                      'repeating-linear-gradient(90deg, #F6F2E8 0px, #F6F2E8 2px, #E4DDCC 2px, #E4DDCC 3px)',
                    borderTop: '1px solid #D5CFBF',
                    borderBottom: '1px solid #D5CFBF',
                  }}
                />
                <div
                  className="bds-face"
                  style={{
                    height: 24,
                    left: 2,
                    right: 4,
                    top: -10,
                    bottom: 'auto',
                    transform: 'rotateX(90deg)',
                    backgroundColor: '#F3EFE4',
                    border: '1px solid #D5CFBF',
                  }}
                />
                <div
                  className="bds-face"
                  style={{
                    height: 24,
                    left: 2,
                    right: 4,
                    top: 'auto',
                    bottom: -10,
                    transform: 'rotateX(-90deg)',
                    backgroundColor: '#E5DFD0',
                    border: '1px solid #D5CFBF',
                  }}
                />
              </div>

              <div className="bds-book-shadow" aria-hidden="true" />
              <div className="bds-mobile-cta">
                {renderBuyButton('btn-buy-book-mobile')}
                <p className="bds-cta-reassurance">{reassuranceLabel}</p>
              </div>
            </div>

            {/* Colonne texte + CTA unique */}
            <div className="flex flex-col gap-4">
              <div className="bds-desktop-head">
                <p className="bds-kicker">{metaLine}</p>
                <h1 className="bds-hero-title">{book.title}</h1>
              </div>

              <div className="bds-body-copy">
                <p style={{ margin: 0 }}>
                  <strong style={{ fontWeight: 700, color: '#191970' }}>Ce livre explore </strong>
                  {narrative.exploreText}
                </p>
                <p style={{ margin: 0 }}>
                  <strong style={{ fontWeight: 700, color: '#191970' }}>Après lecture, tu pourras </strong>
                  {narrative.afterReadingText}
                </p>
              </div>

              <div className="bds-cta-row">
                {renderBuyButton('btn-buy-book')}
                <p className="bds-cta-reassurance">{reassuranceLabel}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2 : SOMMAIRE STATIQUE (défilement normal, livre ouvert 2D fixe) ── */}
      <section className="bds-sommaire" aria-label={`Sommaire de ${book.title}`}>
        <div className="bds-container">
          <div className="bds-sum-grid">
            {/* Titre mobile centré */}
            <div className="bds-mobile-head">
              <p className="bds-sum-kicker">
                {chapters.length > 0 ? `Sommaire · ${chapters.length} chapitres` : 'Vue d’ensemble'}
              </p>
              <h2 className="bds-sum-title">Ce que tu vas découvrir page après page</h2>
            </div>

            {/* Colonne texte & liste des chapitres (gauche sur PC, bas sur mobile) */}
            <div className="flex flex-col gap-4 order-3 md:order-1">
              <div className="bds-desktop-head">
                <p className="bds-sum-kicker">
                  {chapters.length > 0 ? `Sommaire · ${chapters.length} chapitres` : 'Vue d’ensemble'}
                </p>
                <h2 className="bds-sum-title">Ce que tu vas découvrir page après page</h2>
              </div>

              <p className="bds-sum-desc">{narrative.sommaireSummary}</p>

              {listChapters.length > 0 && (
                <div className="bds-chapters-list">
                  {listChapters.map((ch) => (
                    <div key={ch.num} className="bds-chapter-link">
                      <span
                        style={{
                          fontWeight: 600,
                          minWidth: 0,
                          flex: 1,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {ch.num}. {ch.title}
                      </span>
                      {ch.page && (
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: 'rgba(25,25,112,0.58)',
                            flexShrink: 0,
                          }}
                        >
                          p. {ch.page}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Double page ouverte statique (Avant-propos / Sommaire) */}
            <div className="bds-spread-wrap order-2 md:order-2">
              <div className="bds-spread" aria-hidden="true">
                {/* Page gauche : Avant-propos */}
                <div className="bds-page-left">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: '1.5px solid rgba(25,25,112,0.16)',
                        paddingBottom: 5,
                        marginBottom: 8,
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 'clamp(8px, 1.3vw, 10px)',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: '0.08em',
                          color: '#191970',
                        }}
                      >
                        Avant-propos
                      </span>
                      <span style={{ fontSize: 'clamp(6.5px, 1vw, 8px)', fontWeight: 700, color: '#B45309' }}>
                        {categoryLabel}
                      </span>
                    </div>

                    <p
                      style={{
                        margin: '0 0 8px',
                        fontSize: 'clamp(7.2px, 1.15vw, 8.8px)',
                        lineHeight: 1.46,
                        color: '#334155',
                        display: '-webkit-box',
                        WebkitLineClamp: 5,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {`Ce guide explore ${narrative.exploreText}`}
                    </p>

                    <div
                      style={{
                        borderLeft: '2px solid #EAB308',
                        paddingLeft: 7,
                        marginBottom: 8,
                      }}
                    >
                      <p
                        style={{
                          margin: '0 0 2px',
                          fontSize: 'clamp(6.5px, 1vw, 7.8px)',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          color: '#191970',
                        }}
                      >
                        À l’issue de la lecture
                      </p>
                      <p
                        style={{
                          margin: 0,
                          fontSize: 'clamp(6.8px, 1.05vw, 8.2px)',
                          lineHeight: 1.4,
                          color: '#475569',
                          display: '-webkit-box',
                          WebkitLineClamp: 4,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {`Tu pourras ${narrative.afterReadingText}`}
                      </p>
                    </div>

                    <p style={{ margin: 0, fontSize: 'clamp(6.5px, 1vw, 7.8px)', fontWeight: 600, color: '#64748B' }}>
                      {[
                        book.pages ? `${book.pages} pages` : null,
                        chapters.length > 0 ? `${chapters.length} chapitres` : null,
                        book.level || null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 'clamp(7px, 1vw, 8.5px)',
                      color: 'rgba(25,25,112,0.58)',
                      fontWeight: 600,
                    }}
                  >
                    <span>1</span>
                    <span>MIDEESSI Learn</span>
                  </div>
                </div>

                {/* Page droite : Sommaire */}
                <div className="bds-page-right">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        borderBottom: '1.5px solid #EAB308',
                        paddingBottom: 5,
                        marginBottom: 9,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 'clamp(9px, 1.45vw, 11.5px)',
                          fontWeight: 800,
                          letterSpacing: '0.1em',
                          color: '#191970',
                        }}
                      >
                        SOMMAIRE
                      </span>
                      <span style={{ fontSize: 'clamp(6.8px, 1vw, 8.5px)', fontWeight: 700, color: '#B45309' }}>
                        {chapters.length > 0 ? `${chapters.length} chap.` : `${book.pages || ''} p.`}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'clamp(3.5px, 0.8vw, 6.5px)' }}>
                      {(openPageChapters.length > 0
                        ? openPageChapters
                        : [
                            { num: 1, title: 'Introduction & bases', page: 4 },
                            { num: 2, title: 'Fondamentaux essentiels', page: 12 },
                            { num: 3, title: 'Méthodes & outils', page: 24 },
                            { num: 4, title: 'Cas concrets guidés', page: 36 },
                            { num: 5, title: 'Plan d’action pratique', page: 48 },
                          ]
                      ).map((ch) => (
                        <div
                          key={ch.num}
                          style={{
                            display: 'flex',
                            alignItems: 'baseline',
                            gap: 4,
                            fontSize: 'clamp(7px, 1.15vw, 9px)',
                            lineHeight: 1.3,
                            color: '#334155',
                          }}
                        >
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              fontWeight: 600,
                              maxWidth: '82%',
                            }}
                          >
                            {ch.num}. {ch.title}
                          </span>
                          <span
                            style={{
                              flex: 1,
                              borderBottom: '1px dotted rgba(25, 25, 112, 0.28)',
                              minWidth: 6,
                            }}
                          />
                          {ch.page && (
                            <span style={{ color: '#191970', fontWeight: 800, flexShrink: 0 }}>
                              {ch.page}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    <p
                      style={{
                        marginTop: 10,
                        marginBottom: 0,
                        paddingTop: 6,
                        borderTop: '0.5px solid rgba(25, 25, 112, 0.12)',
                        fontSize: 'clamp(6.5px, 1vw, 8px)',
                        lineHeight: 1.38,
                        color: '#64748B',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {narrative.sommaireSummary}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 'clamp(7px, 1vw, 8.5px)',
                      color: 'rgba(25, 25, 112, 0.58)',
                      fontWeight: 600,
                      gap: 6,
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {book.title}
                    </span>
                    <span style={{ flexShrink: 0 }}>3</span>
                  </div>
                </div>
              </div>

              <div className="bds-spread-shadow" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
