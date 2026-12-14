import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, CheckCircle2, Sparkles } from 'lucide-react';
import SEO from '../components/SEO';
import { EssorRichText } from '../components/EssorText';
import { essorSolution, tchaTchaSolution, type Solution } from '../data/solutions';
import { getRoute } from '../utils/routes';

/* ============================================================
   LABORATOIRE PAGE — même design & hiérarchie que NewHome
   ============================================================ */

interface LabProjectCardProps {
  project: Solution;
  index: number;
  highlightBadge: string;
  problemSummary: string;
  secondaryVisual?: string;
}

function LabProjectShowcase({
  project,
  index,
  highlightBadge,
  problemSummary,
  secondaryVisual,
}: LabProjectCardProps) {
  const isReversed = index % 2 === 1;
  const isAvailable = project.status === 'Disponible';

  return (
    <article
      data-scroll-reveal
      className="rounded-[28px] border border-[#E5E7EB] bg-white overflow-hidden transition-all duration-300 hover:border-[#191970]/40"
      style={{ boxShadow: '0 20px 50px rgba(15, 23, 42, 0.06)' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Visual column */}
        <div
          className={`lg:col-span-5 relative bg-[#0B0F1A] flex flex-col justify-between overflow-hidden min-h-[280px] lg:min-h-[420px] ${
            isReversed ? 'lg:order-2' : ''
          }`}
        >
          <img
            src={project.image}
            alt={project.name}
            className="absolute inset-0 w-full h-full object-cover opacity-90"
            loading="lazy"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(11,15,26,0.35) 0%, rgba(11,15,26,0.15) 45%, rgba(11,15,26,0.88) 100%)',
            }}
          />

          <div className="relative z-10 p-6 flex items-center justify-between gap-3">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em]"
              style={{
                backgroundColor: isAvailable ? '#16A34A' : '#FFD700',
                color: isAvailable ? '#FFFFFF' : '#111111',
              }}
            >
              {project.status}
            </span>
            <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1 text-[11px] font-semibold text-white">
              {highlightBadge}
            </span>
          </div>

          <div className="relative z-10 p-6 flex items-end justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={project.logo}
                alt={`Logo ${project.name}`}
                className="w-12 h-12 rounded-2xl object-cover border border-white/25 shadow-lg bg-[#191970]"
              />
              <div>
                <p className="text-white font-bold text-xl leading-tight">
                  <EssorRichText
                    text={project.name}
                    showIcon={project.slug === 'essor'}
                    iconSize={14}
                    linkStyle={{
                      color: '#FFD700',
                      textDecoration: 'underline',
                      textUnderlineOffset: '4px',
                    }}
                  />
                </p>
                <p className="text-xs mt-0.5" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>MIDEESSI Labs · {project.launchDate}</p>
              </div>
            </div>

            {secondaryVisual && (
              <img
                src={secondaryVisual}
                alt={`Aperçu ${project.name}`}
                className="hidden sm:block w-16 h-16 rounded-xl object-cover border border-white/25 shadow-md"
                loading="lazy"
              />
            )}
          </div>
        </div>

        {/* Content column */}
        <div className={`lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between ${isReversed ? 'lg:order-1' : ''}`}>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280] mb-2">
              {project.tagline}
            </p>
            <h2
              className="font-bold text-[#191970] mb-4"
              style={{ fontSize: 'clamp(24px, 3.2vw, 34px)', lineHeight: 1.12, letterSpacing: '-0.02em' }}
            >
              <EssorRichText
                text={project.name}
                showIcon={project.slug === 'essor'}
                iconSize={18}
                linkStyle={{
                  color: '#191970',
                  textDecoration: 'underline',
                  textUnderlineOffset: '5px',
                  textDecorationColor: 'rgba(25, 25, 112, 0.45)',
                }}
              />
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-[#4B5563] mb-5">
              <EssorRichText text={project.description} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
            </p>

            {/* Constat terrain */}
            <div className="rounded-2xl bg-[#F8FAFC] border border-[#E5E7EB] p-4 mb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#191970] mb-1">
                Problème observé sur le terrain
              </p>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                {problemSummary}
              </p>
            </div>

            {/* Points clés */}
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-6">
              {project.features.slice(0, 4).map((feature) => (
                <li key={feature.id} className="flex items-start gap-2 text-xs sm:text-sm text-[#111111]">
                  <CheckCircle2 size={15} className="mt-0.5 flex-shrink-0 text-[#191970]" />
                  <span>
                    <EssorRichText text={feature.title} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
                  </span>
                </li>
              ))}
            </ul>

            {/* Mini stats */}
            {project.stats && project.stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-4 border-y border-[#E5E7EB] mb-6">
                {project.stats.map((stat) => (
                  <div key={stat.label}>
                    <p className="text-base sm:text-lg font-bold text-[#191970]">{stat.value}</p>
                    <p className="text-[11px] text-[#6B7280]">{stat.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={project.slug === 'essor' ? getRoute.essor() : getRoute.projectDetail(project.slug)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#191970] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#141560] hover:-translate-y-0.5"
            >
              Explorer {project.name}
              <ArrowRight size={15} />
            </Link>

            {project.website ? (
              <a
                href={project.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-[#191970]/25 bg-white px-5 py-3 text-sm font-semibold text-[#191970] transition-colors hover:bg-[#F3F4F6]"
              >
                {project.cta.text}
                <ExternalLink size={14} />
              </a>
            ) : (
              <Link
                to={getRoute.contact()}
                className="inline-flex items-center gap-2 rounded-xl border border-[#191970]/25 bg-white px-5 py-3 text-sm font-semibold text-[#191970] transition-colors hover:bg-[#F3F4F6]"
              >
                {project.cta.text}
                <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

const Laboratoire = () => {
  useEffect(() => {
    document.title = 'Laboratoire — MIDEESSI';
  }, []);

  /* ── scroll-reveal observer (identique à NewHome) ── */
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
        description="Découvrez essor.bj et Tcha-Tcha, les solutions développées par le Laboratoire MIDEESSI pour répondre à des besoins concrets au Bénin et en Afrique de l'Ouest."
      />

      <style>{`
        [data-scroll-reveal] {
          opacity: 0;
          transform: translate3d(0, 22px, 0);
          transition: opacity 700ms cubic-bezier(0.2,0,0.2,1),
                      transform 700ms cubic-bezier(0.2,0,0.2,1);
          will-change: opacity, transform;
        }
        [data-scroll-reveal].is-visible {
          opacity: 1;
          transform: translate3d(0, 0, 0);
        }
        @media (prefers-reduced-motion: reduce) {
          [data-scroll-reveal] { opacity:1; transform:none; transition:none; }
        }
      `}</style>

      <div style={{ backgroundColor: '#FAFAFA' }}>
        {/* ═══════════════════════════════════════════════
            HERO — même rythme que HeroSection de NewHome
            ═══════════════════════════════════════════════ */}
        <section
          style={{
            backgroundColor: 'var(--color-bg-primary)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-start',
            padding: 'clamp(88px, 14vh, 132px) 0 clamp(48px, 6vh, 80px)',
          }}
        >
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 w-full">
            <p
              className="text-sm uppercase text-center"
              style={{
                letterSpacing: '0.26em',
                color: 'var(--color-text-secondary)',
                marginBottom: '1.25rem',
              }}
            >
              Laboratoire MIDEESSI
            </p>

            <h1
              className="font-bold text-center mx-auto"
              style={{
                fontSize: 'clamp(36px, 7vw, 62px)',
                lineHeight: 1.06,
                letterSpacing: '-0.04em',
                color: 'var(--color-text-primary)',
                maxWidth: '780px',
              }}
            >
              <span style={{ display: 'block' }}>Découvrez nos</span>
              <span style={{ display: 'block', color: 'var(--color-brand)' }}>innovations</span>
            </h1>

            <p
              className="text-center mx-auto"
              style={{
                marginTop: 'clamp(18px, 2.5vh, 28px)',
                fontSize: 'clamp(16px, 2vw, 20px)',
                lineHeight: 1.75,
                color: 'var(--color-text-secondary)',
                maxWidth: '580px',
              }}
            >
              On repère un problème sur le terrain, on conçoit une solution numérique concrète et durable pour le résoudre.
            </p>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                marginTop: 'clamp(36px, 5vh, 56px)',
              }}
            >
              <div style={{ height: '1px', width: '56px', backgroundColor: '#E5E7EB' }} />
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: 'var(--color-brand)' }} />
              <div style={{ height: '1px', width: '56px', backgroundColor: '#E5E7EB' }} />
            </div>
          </div>
        </section>

        {/* White micro-spacer */}
        <div className="w-full bg-white" style={{ height: '20px', margin: '0 0 1px 0' }} />

        {/* ═══════════════════════════════════════════════
            NOS PROJETS PHARES — ESSOR & TCHA-TCHA
            ═══════════════════════════════════════════════ */}
        <section
          style={{
            backgroundColor: '#FAFAFA',
            paddingTop: 'clamp(40px, 6vh, 72px)',
            paddingBottom: 'clamp(48px, 8vh, 96px)',
          }}
        >
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 space-y-10">
            <LabProjectShowcase
              project={essorSolution}
              index={0}
              highlightBadge="Web & Mobile · Cotonou"
              problemSummary="Découverte d'événements éparpillée sur les statuts WhatsApp, faux billets papier, déperdition de recettes chez les revendeurs informels et manque d'outils festifs locaux."
              secondaryVisual="/projects/essor-card.webp"
            />

            <LabProjectShowcase
              project={tchaTchaSolution}
              index={1}
              highlightBadge="Pilote B2B · Offline-First"
              problemSummary="La majorité des agents Mobile Money suivent encore leurs dépôts, retraits et soldes UV sur des cahiers papier, générant des écarts de caisse, des ruptures de float et aucune visibilité à distance pour les gérants."
              secondaryVisual="/projects/tchatcha-cash.png"
            />
          </div>
        </section>

        {/* ═══════════════════════════════════════════════
            CTA BÊTA-TESTEURS & PROJETS
            ═══════════════════════════════════════════════ */}
        <section
          data-scroll-reveal
          className="border-t border-[#E5E7EB] bg-white"
          style={{ paddingTop: 'clamp(48px, 7vh, 80px)', paddingBottom: 'clamp(48px, 7vh, 80px)' }}
        >
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
            <div
              className="rounded-[28px] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6"
              style={{ backgroundColor: '#191970', color: '#FFFFFF' }}
            >
              <div className="max-w-xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#FFD700] mb-4">
                  <Sparkles size={14} />
                  Programme Bêta & Partenariats
                </div>
                <h2 className="font-bold text-2xl sm:text-3xl mb-3" style={{ letterSpacing: '-0.02em' }}>
                  Testez nos solutions sur le terrain.
                </h2>
                <p className="text-sm sm:text-base text-white/80 leading-relaxed">
                  Vous êtes organisateur d’événements, gérant de kiosques Mobile Money ou simplement curieux de contribuer aux outils tech béninois ? Rejoignez nos phases pilotes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={getRoute.contact()}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFD700] px-6 py-3.5 text-sm font-bold text-[#111111] transition-transform hover:-translate-y-0.5"
                >
                  Devenir bêta-testeur
                  <ArrowRight size={15} />
                </Link>
                <Link
                  to={getRoute.projects()}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Tous les projets
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Laboratoire;
