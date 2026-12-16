import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import { EssorRichText } from '../components/EssorText';
import { essorSolution, tchaTchaSolution, type Solution } from '../data/solutions';
import { getRoute } from '../utils/routes';

/* ============================================================
   LABORATOIRE PAGE — même logique minimaliste que NewHome
   ============================================================ */

interface LabCardItem {
  project: Solution;
  shortDescription: string;
  imageObjectPosition?: string;
  imageBg?: string;
  detailRoute: string;
  secondaryLabel: string;
  secondaryHref: string;
  secondaryExternal?: boolean;
}

function LabProductCard({ item }: { item: LabCardItem }) {
  const { project } = item;
  const isAvailable = project.status === 'Disponible';

  const cardInner = (
    <div
      className="lab-card-inner flex flex-col justify-between text-center h-full bg-[#FAFAFA]"
      style={{
        boxShadow: isAvailable ? 'none' : '0 16px 40px rgba(15, 23, 42, 0.06)',
        border: isAvailable ? 'none' : '1px solid #E5E7EB',
      }}
    >
      {/* 1) Titre + Description courte */}
      <div>
        <h2
          className="font-bold text-[#111827] mb-1.5 sm:mb-2"
          style={{
            fontSize: 'clamp(17px, 3.2vw, 32px)',
            lineHeight: 1.12,
            letterSpacing: '-0.02em',
          }}
        >
          {project.slug === 'essor' ? (
            <EssorRichText
              text={project.name}
              showIcon
              iconSize={14}
              linkStyle={{
                color: '#191970',
                textDecoration: 'underline',
                textUnderlineOffset: '4px',
                textDecorationColor: 'rgba(25, 25, 112, 0.42)',
              }}
            />
          ) : (
            project.name
          )}
        </h2>

        <p
          className="mx-auto text-[#4B5563]"
          style={{
            fontSize: 'clamp(11.5px, 1.45vw, 15px)',
            lineHeight: 1.48,
            maxWidth: '34ch',
          }}
        >
          <EssorRichText
            text={item.shortDescription}
            linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: '3px' }}
          />
        </p>
      </div>

      {/* 2) Visuel pur (aucun badge ni vignette superposée) */}
      <div
        className="lab-card-visual relative w-full overflow-hidden my-3 sm:my-5"
        style={{ backgroundColor: item.imageBg ?? '#F8FAFC' }}
      >
        <img
          src={project.image}
          alt={project.name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          style={{ objectPosition: item.imageObjectPosition ?? 'center' }}
        />
      </div>

      {/* 3) CTA alignés façon NewHome */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 pt-0.5">
        <Link
          to={item.detailRoute}
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-[#191970] px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-semibold text-white transition-transform duration-200 hover:scale-[1.03]"
        >
          Découvrir
        </Link>

        {item.secondaryExternal ? (
          <a
            href={item.secondaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-semibold text-[#191970] hover:opacity-75 transition-opacity py-1"
            style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}
          >
            <span>{item.secondaryLabel}</span>
            <ExternalLink size={11} aria-hidden="true" />
          </a>
        ) : (
          <Link
            to={item.secondaryHref}
            className="inline-flex items-center justify-center text-[11px] sm:text-xs font-medium text-[#5E6472] hover:text-[#191970] transition-colors py-1"
          >
            {item.secondaryLabel}
          </Link>
        )}
      </div>
    </div>
  );

  if (isAvailable) {
    return (
      <article data-scroll-reveal className="group lab-gold-shell h-full">
        {/* Halo scintillant doré rotatif dans la bordure 2px */}
        <div aria-hidden="true" className="lab-gold-spinner" />
        {/* Éclats dorés subtils sur les coins opposés */}
        <span aria-hidden="true" className="lab-gold-glint lab-gold-glint-a" />
        <span aria-hidden="true" className="lab-gold-glint lab-gold-glint-b" />
        {cardInner}
      </article>
    );
  }

  return (
    <article data-scroll-reveal className="group lab-plain-shell h-full">
      {cardInner}
    </article>
  );
}

const LAB_CARDS: LabCardItem[] = [
  {
    project: essorSolution,
    shortDescription: 'Créez votre événement sur essor.bj, encaissez via MoMo et lancez des jeux.',
    imageObjectPosition: 'center center',
    imageBg: '#0E1444',
    detailRoute: getRoute.essor(),
    secondaryLabel: 'essor.bj',
    secondaryHref: 'https://essor.bj',
    secondaryExternal: true,
  },
  {
    project: tchaTchaSolution,
    shortDescription: 'Gestion de caisse hors-ligne et alertes de float pour agents Mobile Money.',
    imageObjectPosition: '50% 58%',
    imageBg: '#111827',
    detailRoute: getRoute.projectDetail(tchaTchaSolution.slug),
    secondaryLabel: 'Devenir pilote',
    secondaryHref: getRoute.contact(),
    secondaryExternal: false,
  },
];

const Laboratoire = () => {
  useEffect(() => {
    document.title = 'Laboratoire — MIDEESSI';
  }, []);

  useEffect(() => {
    const revealItems = document.querySelectorAll('[data-scroll-reveal]');
    if (!revealItems.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add('is-visible');
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -20px 0px' }
    );

    revealItems.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <SEO
        title="Laboratoire MIDEESSI — Innovations Maison"
        description="Découvrez essor.bj et Tcha-Tcha, les solutions développées par le Laboratoire MIDEESSI pour répondre à des besoins concrets au Bénin."
      />

      <style>{`
        [data-scroll-reveal] {
          opacity: 0;
          transform: translate3d(0, 20px, 0);
          transition: opacity 650ms cubic-bezier(0.2, 0, 0.2, 1),
                      transform 650ms cubic-bezier(0.2, 0, 0.2, 1);
          will-change: opacity, transform;
        }
        [data-scroll-reveal].is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }

        /* Grille toujours horizontale à 2 colonnes (y compris mobile 375px) */
        .lab-grid-container {
          max-width: 1200px;
          margin: 0 auto;
          padding-left: 10px;
          padding-right: 10px;
        }
        @media (min-width: 640px) {
          .lab-grid-container {
            padding-left: 24px;
            padding-right: 24px;
          }
        }
        @media (min-width: 1024px) {
          .lab-grid-container {
            padding-left: 48px;
            padding-right: 48px;
          }
        }
        .lab-cards-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
          align-items: stretch;
        }
        @media (min-width: 640px) {
          .lab-cards-grid {
            gap: 24px;
          }
        }

        .lab-plain-shell,
        .lab-gold-shell {
          display: flex;
          flex-direction: column;
          height: 100%;
          border-radius: 20px;
          overflow: hidden;
        }
        .lab-card-inner {
          position: relative;
          z-index: 2;
          flex: 1;
          border-radius: 18px;
          padding: 16px 11px;
        }
        @media (min-width: 640px) {
          .lab-plain-shell {
            border-radius: 28px;
          }
          .lab-card-inner {
            border-radius: 26px;
            padding: 32px 28px;
          }
        }
        @media (min-width: 1024px) {
          .lab-card-inner {
            padding: 38px 36px;
          }
        }

        .lab-card-visual {
          height: 126px;
          border-radius: 12px;
        }
        @media (min-width: 640px) {
          .lab-card-visual {
            height: 220px;
            border-radius: 16px;
          }
        }
        @media (min-width: 1024px) {
          .lab-card-visual {
            height: 260px;
          }
        }

        /* Contour doré or qui scintille autour de l’innovation disponible */
        .lab-gold-shell {
          position: relative;
          padding: 2.5px;
          border-radius: 20px;
          overflow: hidden;
          background: linear-gradient(135deg, #B8860B 0%, #FFD700 38%, #FFF7CC 55%, #D4AF37 100%);
          box-shadow:
            0 14px 36px rgba(212, 175, 55, 0.24),
            0 0 0 1px rgba(255, 215, 0, 0.32);
        }
        @media (min-width: 640px) {
          .lab-gold-shell {
            padding: 2.5px;
            border-radius: 28px;
          }
        }

        @keyframes labGoldSweep {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to   { transform: translate(-50%, -50%) rotate(360deg); }
        }
        .lab-gold-spinner {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 220%;
          height: 220%;
          z-index: 1;
          background: conic-gradient(
            from 0deg,
            #9A7010 0deg,
            #D4AF37 55deg,
            #FFF8D6 95deg,
            #FFD700 125deg,
            #8B640B 185deg,
            #D4AF37 240deg,
            #FFFDF0 280deg,
            #FFD700 315deg,
            #9A7010 360deg
          );
          animation: labGoldSweep 4.6s linear infinite;
          pointer-events: none;
        }

        @keyframes labGoldGlint {
          0%, 100% { opacity: 0.2; transform: scale(0.55) rotate(0deg); }
          45%      { opacity: 1; transform: scale(1.15) rotate(45deg); }
          65%      { opacity: 0.45; transform: scale(0.8) rotate(75deg); }
        }
        .lab-gold-glint {
          position: absolute;
          width: 14px;
          height: 14px;
          z-index: 3;
          pointer-events: none;
          background: radial-gradient(circle, #FFFFFF 0%, #FFF4B8 38%, rgba(255, 215, 0, 0) 74%);
          filter: drop-shadow(0 0 6px rgba(255, 232, 128, 0.95));
          animation: labGoldGlint 3.2s ease-in-out infinite;
        }
        .lab-gold-glint-a {
          top: -3px;
          right: 18%;
        }
        .lab-gold-glint-b {
          bottom: -3px;
          left: 16%;
          animation-delay: 1.6s;
        }

        @media (prefers-reduced-motion: reduce) {
          [data-scroll-reveal] { opacity: 1; transform: none; transition: none; }
          .lab-gold-spinner,
          .lab-gold-glint { animation: none !important; }
        }
      `}</style>

      <div style={{ backgroundColor: '#FAFAFA' }}>
        {/* ═══════════════════════════════════════════════
            HERO — même rythme calme que NewHome
            ═══════════════════════════════════════════════ */}
        <section
          style={{
            backgroundColor: '#FFFFFF',
            padding: 'clamp(88px, 12vh, 124px) 0 clamp(36px, 5vh, 56px)',
          }}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-12 text-center">
            <p
              className="text-xs sm:text-sm uppercase mb-3"
              style={{ letterSpacing: '0.24em', color: '#5E6472' }}
            >
              Laboratoire MIDEESSI
            </p>
            <h1
              className="font-bold mx-auto"
              style={{
                fontSize: 'clamp(32px, 6.2vw, 56px)',
                lineHeight: 1.06,
                letterSpacing: '-0.035em',
                color: '#111111',
                maxWidth: '720px',
              }}
            >
              Nos innovations maison
            </h1>
            <p
              className="mx-auto mt-4"
              style={{
                fontSize: 'clamp(15px, 1.8vw, 19px)',
                lineHeight: 1.65,
                color: '#5E6472',
                maxWidth: '48ch',
              }}
            >
              Des solutions pensées pour le terrain, simples à utiliser dès aujourd’hui.
            </p>
          </div>
        </section>

        {/* White spacer matching NewHome */}
        <div className="w-full bg-white border-t border-[#F1F5F9]" style={{ height: '16px' }} />

        {/* ═══════════════════════════════════════════════
            2 CARTES VERTICALES POSÉES HORIZONTALEMENT
            (même sur mobile — contour doré scintillant sur dispo)
            ═══════════════════════════════════════════════ */}
        <section
          style={{
            backgroundColor: '#FFFFFF',
            paddingTop: 'clamp(24px, 4vh, 44px)',
            paddingBottom: 'clamp(44px, 7vh, 80px)',
          }}
        >
          <div className="lab-grid-container">
            <div className="lab-cards-grid">
              {LAB_CARDS.map((item) => (
                <LabProductCard key={item.project.id} item={item} />
              ))}
            </div>
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            BAS DE PAGE SOBRE (esprit ContactSection NewHome)
            ═══════════════════════════════════════════════ */}
        <section
          data-scroll-reveal
          className="border-t border-[#E5E7EB]"
          style={{
            backgroundColor: '#FAFAFA',
            paddingTop: 'clamp(44px, 6vh, 72px)',
            paddingBottom: 'clamp(56px, 8vh, 88px)',
          }}
        >
          <div className="max-w-[720px] mx-auto px-5 text-center">
            <h2
              className="font-bold text-[#111827]"
              style={{ fontSize: 'clamp(22px, 3.4vw, 32px)', letterSpacing: '-0.02em', lineHeight: 1.15 }}
            >
              Envie de tester sur le terrain ?
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#5E6472] mx-auto" style={{ maxWidth: '44ch', lineHeight: 1.6 }}>
              Organisateurs d’événements ou gérants Mobile Money, rejoignez nos prochaines phases pilotes.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={getRoute.contact()}
                className="inline-flex items-center justify-center rounded-full bg-[#191970] px-5 py-2.5 text-sm font-semibold text-white transition-transform duration-200 hover:scale-[1.03]"
              >
                Devenir bêta-testeur
              </Link>
              <Link
                to={getRoute.projects()}
                className="inline-flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-5 py-2.5 text-sm font-semibold text-[#191970] transition-colors hover:border-[#191970]/40"
              >
                Tous les projets
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Laboratoire;
