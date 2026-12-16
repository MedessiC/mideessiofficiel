import { Link } from 'react-router-dom';
import { ROUTES, getRoute } from '../utils/routes';
import { getBookSlug, type BookRecord } from '../utils/bookMeta';

interface LibraryBannerSectionProps {
  featuredBook?: BookRecord | null;
}

const DEFAULT_BOOK_SLUG = 'cybersecurite-les-bases-pour-comprendre';

const LibraryBannerSection = ({ featuredBook }: LibraryBannerSectionProps) => {
  const featuredSlug = featuredBook ? getBookSlug(featuredBook) : DEFAULT_BOOK_SLUG;
  const featuredHref = featuredSlug ? getRoute.libraryDetail(featuredSlug) : ROUTES.LIBRARY;
  const isFree = !featuredBook || Number(featuredBook.price || 0) === 0;
  const pageCount = featuredBook?.pages ? Number(featuredBook.pages) : 66;
  const shortTitle = featuredBook?.title
    ? featuredBook.title.split(':')[0].trim()
    : 'Cybersécurité';

  return (
    <section
      className="library-banner-section"
      aria-label="Bibliothèque MIDEESSI"
      data-scroll-reveal
    >
      <style>{`
        .library-banner-section {
          position: relative;
          width: 100%;
          overflow: hidden;
          color: #0F172A;
          background:
            radial-gradient(52% 72% at 26% 50%, #FAF6EA 0%, rgba(250, 246, 234, 0.72) 56%, rgba(244, 234, 207, 0) 100%),
            radial-gradient(48% 60% at 92% 88%, #F4EACF 0%, rgba(244, 234, 207, 0) 74%),
            linear-gradient(135deg, #FDF9F0 0%, #FAF6EA 38%, #FBF4E1 72%, #F4EACF 100%);
        }

        .library-banner-inner {
          position: relative;
          z-index: 2;
          max-width: 1280px;
          min-height: clamp(460px, 60svh, 620px);
          margin: 0 auto;
          padding: clamp(40px, 5vw, 68px) clamp(24px, 4.5vw, 56px);
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr);
          grid-template-areas:
            "stage copy"
            "stage ctas";
          align-content: center;
          align-items: center;
          column-gap: clamp(28px, 4.5vw, 68px);
        }

        .library-banner-stage {
          grid-area: stage;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
        }

        .library-banner-pedestal-wrap {
          position: relative;
          width: 100%;
          max-width: 560px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .library-banner-pedestal-img {
          display: block;
          width: 100%;
          height: auto;
          object-fit: contain;
          user-select: none;
          -webkit-mask-image: radial-gradient(ellipse 88% 86% at 50% 50%, #000 72%, transparent 100%);
          mask-image: radial-gradient(ellipse 88% 86% at 50% 50%, #000 72%, transparent 100%);
        }

        .library-banner-copy {
          grid-area: copy;
          align-self: end;
          padding-bottom: 24px;
          max-width: 540px;
        }

        .library-banner-eyebrow {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #A86E1A;
          margin: 0 0 12px;
        }

        .library-banner-title {
          font-size: clamp(30px, 3.8vw, 48px);
          font-weight: 800;
          line-height: 1.06;
          letter-spacing: -0.032em;
          color: #191970;
          margin: 0;
        }

        .library-banner-desc {
          margin-top: 16px;
          font-size: clamp(14.5px, 1.15vw, 16px);
          line-height: 1.65;
          color: #475569;
          max-width: 490px;
        }

        .library-banner-meta {
          margin-top: 14px;
          font-size: 13px;
          font-weight: 600;
          color: #191970;
          letter-spacing: -0.01em;
        }
        .library-banner-meta span {
          color: #6B5E46;
          font-weight: 500;
        }

        .library-banner-ctas {
          grid-area: ctas;
          align-self: start;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: nowrap;
        }

        .library-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 28px;
          border-radius: 9999px;
          background: #191970;
          border: 1.5px solid transparent;
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          letter-spacing: -0.01em;
          white-space: nowrap;
          box-shadow: 0 12px 26px rgba(25, 25, 112, 0.18);
          transition: transform 180ms ease, background-color 180ms ease;
        }
        .library-btn-primary:hover {
          background: #141560;
          transform: translateY(-1px);
        }

        .library-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 24px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.85);
          border: 1.5px solid rgba(25, 25, 112, 0.2);
          color: #191970;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          white-space: nowrap;
          backdrop-filter: blur(8px);
          transition: transform 180ms ease, background-color 180ms ease;
        }
        .library-btn-secondary:hover {
          background: #FFFFFF;
          transform: translateY(-1px);
        }

        @media (max-width: 820px) {
          .library-banner-inner {
            min-height: auto;
            grid-template-columns: 1fr;
            grid-template-areas:
              "copy"
              "ctas"
              "stage";
            text-align: center;
            padding: 40px 20px 26px;
            gap: 0;
          }

          .library-banner-copy {
            align-self: auto;
            padding-bottom: 18px;
            max-width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
          }

          .library-banner-eyebrow { font-size: 11px; margin-bottom: 10px; }
          .library-banner-title { font-size: 28px; max-width: 340px; }
          .library-banner-desc { margin-top: 12px; font-size: 13.5px; line-height: 1.55; max-width: 340px; }
          .library-banner-meta { margin-top: 10px; font-size: 12px; }

          .library-banner-ctas {
            align-self: auto;
            justify-content: center;
            gap: 10px;
            width: 100%;
            padding-bottom: 20px;
          }

          .library-btn-primary,
          .library-btn-secondary {
            flex: 1 1 0;
            max-width: 175px;
            padding: 12px 14px;
            font-size: 13px;
          }

          .library-banner-pedestal-wrap {
            max-width: 310px;
          }
        }
      `}</style>

      <div className="library-banner-inner">
        <div className="library-banner-stage">
          <div className="library-banner-pedestal-wrap">
            <img
              className="library-banner-pedestal-img"
              src="/library-books-pedestal.webp"
              alt="Trois livres MIDEESSI posés sur un socle dont le guide Cybersécurité"
              width={960}
              height={720}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>

        <div className="library-banner-copy">
          <p className="library-banner-eyebrow">Bibliothèque · MIDEESSI Learn</p>
          <h2 className="library-banner-title">
            Des guides clairs pour apprendre à ton rythme
          </h2>
          <p className="library-banner-desc">
            Des livres pratiques rédigés par MIDEESSI pour comprendre l’essentiel, étape par étape, sans jargon inutile. Lis en ligne ou garde ton exemplaire.
          </p>
          <p className="library-banner-meta">
            Guide à la une : {shortTitle}{' '}
            <span>
              · {pageCount} pages{isFree ? ' · Gratuit' : ''}
            </span>
          </p>
        </div>

        <div className="library-banner-ctas">
          <Link to={ROUTES.LIBRARY} className="library-btn-primary">
            Explorer la bibliothèque
          </Link>
          <Link to={featuredHref} className="library-btn-secondary">
            {isFree ? 'Lire le guide' : 'Découvrir'}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default LibraryBannerSection;
