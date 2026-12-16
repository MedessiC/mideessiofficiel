import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Mail, MessageCircle } from 'lucide-react';
import SEO from '../components/SEO';
import { EssorRichText } from '../components/EssorText';
import { getCategoryInfo, getSolutionBySlug, solutions } from '../data/solutions';
import { getIcon } from '../utils/iconMapper';
import { getRoute } from '../utils/routes';

interface ProjectDetailProps {
  overrideSlug?: string;
}

const ProjectDetail = ({ overrideSlug }: ProjectDetailProps) => {
  const { slug: paramSlug } = useParams();
  const navigate = useNavigate();
  const slug = overrideSlug ?? paramSlug;
  const project = slug ? getSolutionBySlug(slug) : undefined;

  useEffect(() => {
    if (!project) {
      navigate(getRoute.projects(), { replace: true });
      return;
    }
    document.title = `${project.name} — Projets MIDEESSI`;
  }, [project, navigate]);

  if (!project) {
    return null;
  }

  const categoryInfo = getCategoryInfo(project.category);
  const otherProjects = solutions.filter((item) => item.slug !== project.slug).slice(0, 3);
  const isAvailable = project.status === 'Disponible';

  const secondaryGallery: Record<string, { src: string; caption: string }> = {
    essor: {
      src: '/projects/essor-card.webp',
      caption: 'Carte interactive, billetterie QR et découverte locale à Cotonou',
    },
    'tcha-tcha': {
      src: '/projects/tchatcha-cash.png',
      caption: 'Suivi rigoureux du cash physique et des soldes virtuels Mobile Money',
    },
  };

  const extraVisual = secondaryGallery[project.slug];

  return (
    <div style={{ backgroundColor: '#FAFAFA' }} className="min-h-screen text-[#111111]">
      <SEO title={`${project.name} — MIDEESSI`} description={project.description} />

      {/* ── Hero ── */}
      <section style={{ paddingTop: 'clamp(88px, 12vh, 130px)', paddingBottom: '56px' }}>
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
          <Link
            to={getRoute.projects()}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#6B7280] hover:text-[#191970] transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            Tous les projets
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5 mb-5">
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{
                    backgroundColor: isAvailable ? '#16A34A' : '#FFD700',
                    color: isAvailable ? '#FFFFFF' : '#111111',
                  }}
                >
                  {project.status}
                </span>
                {categoryInfo && (
                  <span className="inline-flex items-center rounded-full bg-[#ECEEF4] px-3 py-1 text-[11px] font-semibold text-[#191970]">
                    {categoryInfo.name}
                  </span>
                )}
                {project.launchDate && (
                  <span className="text-xs font-medium text-[#6B7280]">Lancement {project.launchDate}</span>
                )}
              </div>

              <div className="flex items-center gap-4 mb-4">
                <img
                  src={project.logo}
                  alt={`Logo ${project.name}`}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover border border-[#E5E7EB] bg-[#191970] shadow-sm"
                />
                <h1
                  className="font-bold text-[#191970]"
                  style={{ fontSize: 'clamp(34px, 5vw, 56px)', lineHeight: 1.04, letterSpacing: '-0.03em' }}
                >
                  <EssorRichText
                    text={project.name}
                    showIcon={project.slug === 'essor'}
                    iconSize={22}
                    linkStyle={{
                      color: '#191970',
                      textDecoration: 'underline',
                      textUnderlineOffset: '6px',
                      textDecorationColor: 'rgba(25, 25, 112, 0.45)',
                    }}
                  />
                </h1>
              </div>

              <p className="text-base sm:text-xl font-medium text-[#111111] mb-4">{project.tagline}</p>
              <p className="text-sm sm:text-base leading-relaxed text-[#4B5563] mb-8 max-w-2xl">
                <EssorRichText text={project.longDescription} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {project.website ? (
                  <a
                    href={project.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#191970] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#141560] hover:-translate-y-0.5"
                  >
                    {project.cta.text}
                    <ExternalLink size={15} />
                  </a>
                ) : (
                  <Link
                    to={getRoute.contact()}
                    className="inline-flex items-center gap-2 rounded-full bg-[#191970] px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-[#141560] hover:-translate-y-0.5"
                  >
                    {project.cta.text}
                    <ArrowRight size={15} />
                  </Link>
                )}

                <Link
                  to={getRoute.laboratoire()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-5 py-3.5 text-sm font-semibold text-[#111111] transition-colors hover:border-[#191970]/40"
                >
                  Laboratoire MIDEESSI
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div
                className="rounded-[28px] overflow-hidden border border-[#E5E7EB] bg-white"
                style={{ boxShadow: '0 24px 60px rgba(15,23,42,0.08)' }}
              >
                <img
                  src={project.image}
                  alt={project.name}
                  className="w-full h-[260px] sm:h-[320px] object-cover"
                />
                {extraVisual && (
                  <div className="p-4 bg-white border-t border-[#E5E7EB] flex items-center gap-4">
                    <img
                      src={extraVisual.src}
                      alt={extraVisual.caption}
                      className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-[#E5E7EB]"
                    />
                    <p className="text-xs sm:text-sm text-[#4B5563] leading-snug">{extraVisual.caption}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      {project.stats && project.stats.length > 0 && (
        <section className="border-y border-[#E5E7EB] bg-white py-10">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12 grid grid-cols-2 md:grid-cols-4 gap-6">
            {project.stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-[#FAFAFA] border border-[#E5E7EB] p-5">
                <p className="text-2xl sm:text-3xl font-bold text-[#191970] tracking-tight">{stat.value}</p>
                <p className="text-xs sm:text-sm text-[#6B7280] mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Fonctionnalités Clés ── */}
      <section className="py-16 sm:py-20">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280] block mb-2">
              Architecture & Usages
            </span>
            <h2 className="font-bold text-2xl sm:text-4xl text-[#191970] tracking-tight">
              Fonctionnalités principales
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {project.features.map((feature) => {
              const Icon = getIcon(feature.iconName);
              return (
                <div
                  key={feature.id}
                  className="rounded-2xl border border-[#E5E7EB] bg-white p-6 transition-all hover:border-[#191970]/40"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#ECEEF4] text-[#191970] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-lg text-[#111111] mb-2">
                    <EssorRichText text={feature.title} linkStyle={{ color: '#191970', textDecoration: 'underline' }} />
                  </h3>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    <EssorRichText text={feature.description} linkStyle={{ color: '#191970', fontWeight: 600, textDecoration: 'underline' }} />
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Avantages, Cible & Stack ── */}
      <section className="border-t border-[#E5E7EB] bg-white py-16 sm:py-20">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280] block mb-2">
              Impact & Bénéfices
            </span>
            <h2 className="font-bold text-2xl sm:text-3xl text-[#191970] mb-6 tracking-tight">
              Pourquoi nous l’avons construit
            </h2>
            <ul className="space-y-3.5">
              {project.benefits.map((benefit, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-4 text-sm sm:text-base text-[#111111]"
                >
                  <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0 text-[#191970]" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
              <h3 className="font-bold text-lg text-[#191970] mb-4">Public cible</h3>
              <div className="flex flex-wrap gap-2">
                {project.targetAudience.map((audience) => (
                  <span
                    key={audience}
                    className="rounded-full bg-white border border-[#E5E7EB] px-3.5 py-1.5 text-xs font-medium text-[#111111]"
                  >
                    {audience}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] bg-[#FAFAFA] p-6">
              <h3 className="font-bold text-lg text-[#191970] mb-4">Technologies</h3>
              <div className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full bg-[#191970] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#191970] text-white p-6">
              <h3 className="font-bold text-lg mb-2">Un retour ou un partenariat ?</h3>
              <p className="text-xs sm:text-sm text-white/80 mb-4 leading-relaxed">
                Contactez l’équipe MIDEESSI TECH SARL pour tester{' '}
                <EssorRichText text={project.name} linkStyle={{ color: '#FFD700', fontWeight: 600, textDecoration: 'underline' }} />
                , proposer un partenariat ou intégrer votre organisation.
              </p>
              <div className="space-y-2 text-xs sm:text-sm">
                <a
                  href={`mailto:${project.contact.email}`}
                  className="flex items-center gap-2 text-white hover:text-[#FFD700] transition-colors"
                >
                  <Mail size={14} />
                  {project.contact.email}
                </a>
                {project.contact.whatsapp && (
                  <p className="flex items-center gap-2 text-white/90">
                    <MessageCircle size={14} />
                    {project.contact.whatsapp}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Autres Projets ── */}
      {otherProjects.length > 0 && (
        <section className="border-t border-[#E5E7EB] bg-[#FAFAFA] py-16">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-12">
            <div className="flex items-center justify-between gap-4 mb-8">
              <h2 className="font-bold text-2xl text-[#191970]">Autres initiatives MIDEESSI</h2>
              <Link
                to={getRoute.projects()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#191970] hover:underline"
              >
                Voir tout
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {otherProjects.map((item) => (
                <Link
                  key={item.id}
                  to={getRoute.projectDetail(item.slug)}
                  className="group rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden transition-all hover:border-[#191970]"
                >
                  <div className="h-40 bg-[#F3F4F6] overflow-hidden relative">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    <span className="absolute top-3 left-3 rounded-md bg-[#191970] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
                      {item.status}
                    </span>
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-[#191970] mb-1">{item.name}</h3>
                    <p className="text-xs text-[#6B7280] line-clamp-2">{item.tagline}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ProjectDetail;
