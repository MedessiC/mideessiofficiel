import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ExternalLink } from 'lucide-react';
import SEO from '../components/SEO';
import { EssorRichText } from '../components/EssorText';
import { solutions } from '../data/solutions';
import { getRoute } from '../utils/routes';

const Projects = () => {
  useEffect(() => {
    document.title = 'Nos Projets — MIDEESSI';
  }, []);

  return (
    <div style={{ backgroundColor: '#FAFAFA' }}>
      <SEO
        title="Nos Projets — MIDEESSI"
        description="Découvrez nos projets et initiatives technologiques concrètes développées au Bénin, dont essor.bj et Tcha-Tcha."
      />

      {/* ── Section Hero ── */}
      <section style={{ paddingTop: 'clamp(88px, 12vh, 132px)', paddingBottom: '64px' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
          <div className="max-w-3xl">
            <span className="text-xs font-medium uppercase tracking-[0.14em] mb-4 block" style={{ color: '#6B7280' }}>
              Initiatives & Réalisations
            </span>
            <div className="w-12 h-0.5 mb-8" style={{ backgroundColor: '#E5E7EB' }} />
            <h1
              className="font-bold mb-6"
              style={{
                fontSize: 'clamp(36px, 6vw, 64px)',
                lineHeight: 1.05,
                color: '#191970',
                letterSpacing: '-0.02em',
              }}
            >
              Du terrain à la solution.
            </h1>
            <p
              className="text-base leading-relaxed mb-8 max-w-2xl"
              style={{ color: '#4B5563', fontSize: 'clamp(16px, 2vw, 19px)' }}
            >
              Chaque projet MIDEESSI répond à une observation de terrain et à un problème réel au Bénin et en Afrique de l’Ouest.
            </p>
          </div>
        </div>
      </section>

      {/* ── Section Grille des Projets ── */}
      <section style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid #E5E7EB', paddingTop: 'var(--section-py)', paddingBottom: 'var(--section-py)' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {solutions.map((solution) => {
              const isAvailable = solution.status === 'Disponible';
              return (
                <div
                  key={solution.id}
                  className="group bg-[#FAFAFA] rounded-2xl overflow-hidden border border-[#E5E7EB] flex flex-col transition-all duration-200 hover:border-[#191970]"
                  style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                >
                  {/* Image */}
                  <div className="h-56 bg-[#F3F4F6] overflow-hidden relative">
                    {solution.image ? (
                      <img
                        src={solution.image}
                        alt={solution.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-4xl">🚀</div>
                    )}
                    {solution.status && (
                      <span
                        className="absolute top-3 left-3 text-[10px] font-semibold uppercase tracking-[0.1em] px-2.5 py-1 rounded-md"
                        style={{
                          backgroundColor: isAvailable ? '#16A34A' : '#191970',
                          color: '#FAFAFA',
                        }}
                      >
                        {solution.status}
                      </span>
                    )}
                    {solution.logo && !solution.logo.includes('via.placeholder.com') && (
                      <img
                        src={solution.logo}
                        alt={`Logo ${solution.name}`}
                        className="absolute bottom-3 left-3 w-11 h-11 rounded-xl object-cover border border-white/40 shadow-md bg-[#191970]"
                        loading="lazy"
                      />
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-8 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <h2 className="font-bold text-xl" style={{ color: '#191970' }}>
                          <EssorRichText
                            text={solution.name}
                            showIcon={solution.slug === 'essor'}
                            iconSize={15}
                            linkStyle={{
                              color: '#191970',
                              textDecoration: 'underline',
                              textUnderlineOffset: '4px',
                            }}
                          />
                        </h2>
                        {solution.launchDate && (
                          <span className="text-[11px] font-medium text-[#6B7280]">{solution.launchDate}</span>
                        )}
                      </div>
                      <p className="text-xs font-medium mb-4" style={{ color: '#6B7280' }}>
                        {solution.tagline}
                      </p>
                      <p className="text-sm leading-relaxed mb-6" style={{ color: '#4B5563' }}>
                        <EssorRichText text={solution.description} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
                      </p>

                      {solution.features && solution.features.length > 0 && (
                        <ul className="space-y-2 mb-6">
                          {solution.features.slice(0, 3).map((feature, i) => (
                            <li key={feature.id || i} className="flex items-start gap-2.5 text-xs" style={{ color: '#111111' }}>
                              <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0" style={{ color: '#191970' }} />
                              <span>
                                <EssorRichText text={feature.title} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-4">
                      <Link
                        to={getRoute.projectDetail(solution.slug)}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold group-hover:gap-2.5 transition-all"
                        style={{ color: '#191970' }}
                      >
                        Découvrir l&apos;initiative
                        <ArrowRight size={14} />
                      </Link>

                      {solution.website && (
                        <a
                          href={solution.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#6B7280] hover:text-[#191970] transition-colors"
                        >
                          {solution.slug === 'essor' ? 'essor.bj' : 'Accéder'}
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Projects;
