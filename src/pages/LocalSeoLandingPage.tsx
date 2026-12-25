import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import SEO from '../components/SEO';
import {
  LOCAL_SEO_PAGES,
  MIDEESSI_COMPANY_PROOF,
  type LocalSeoPageSlug,
  buildLocalSeoStructuredData,
  buildLocalSeoWhatsAppUrl,
} from '../data/localSeoPages';
import { getRoute } from '../utils/routes';
import { trackAccesViewContent, trackMetaWhatsAppContact } from '../utils/metaPixel';

interface LocalSeoLandingPageProps {
  slug: LocalSeoPageSlug;
}

export default function LocalSeoLandingPage({ slug }: LocalSeoLandingPageProps) {
  const page = LOCAL_SEO_PAGES[slug];
  const [openFaq, setOpenFaq] = useState<number>(0);
  const trackedSlugRef = useRef<string | null>(null);

  const structuredData = useMemo(() => buildLocalSeoStructuredData(page), [page]);

  useEffect(() => {
    setOpenFaq(0);
    if (trackedSlugRef.current === page.slug) return;
    trackedSlugRef.current = page.slug;
    trackAccesViewContent({
      packSlug: page.packSlug,
      packName: page.packName,
      value: page.startingPriceNumber,
    });
  }, [page.slug, page.packSlug, page.packName, page.startingPriceNumber]);

  const handleWhatsAppClick = (placement: 'hero' | 'pricing' | 'company' | 'bottom') => {
    trackMetaWhatsAppContact({
      source: `seo_${page.slug}_${placement}`,
      packSlug: page.packSlug,
      packName: page.packName,
      value: page.startingPriceNumber,
    });
  };

  const heroWhatsAppUrl = buildLocalSeoWhatsAppUrl(page.whatsappHeroMessage);
  const midWhatsAppUrl = buildLocalSeoWhatsAppUrl(page.whatsappMidMessage);
  const bottomWhatsAppUrl = buildLocalSeoWhatsAppUrl(page.whatsappBottomMessage);

  return (
    <div style={{ backgroundColor: '#FAFAFA', color: '#111111' }} className="min-h-screen">
      <SEO
        title={page.seoTitle}
        description={page.seoDescription}
        keywords={page.seoKeywords}
        image="/og/solutions.jpg"
        structuredData={structuredData}
      />

      <style>{`
        .seo-cta-row {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          gap: 12px;
          width: 100%;
        }
        .seo-cta-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background-color: #191970;
          color: #FAFAFA;
          border: 1px solid #191970;
          border-radius: 9999px;
          padding: 14px 24px;
          font-size: 14.5px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          text-decoration: none;
          transition: background-color 180ms ease, transform 140ms ease, box-shadow 180ms ease;
        }
        .seo-cta-primary:hover {
          background-color: #141560;
          transform: translateY(-1px);
          box-shadow: 0 6px 18px rgba(25, 25, 112, 0.18);
        }
        .seo-cta-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background-color: #FFFFFF;
          color: #191970;
          border: 1px solid #191970;
          border-radius: 9999px;
          padding: 14px 24px;
          font-size: 14.5px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          text-decoration: none;
          transition: background-color 180ms ease, border-color 180ms ease;
        }
        .seo-cta-secondary:hover {
          background-color: #F3F4F6;
        }
        .seo-cta-primary-inverse {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background-color: #FFFFFF;
          color: #191970;
          border: 1px solid #FFFFFF;
          border-radius: 9999px;
          padding: 14px 24px;
          font-size: 14.5px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          text-decoration: none;
          transition: background-color 180ms ease, transform 140ms ease;
        }
        .seo-cta-primary-inverse:hover {
          background-color: #F3F4F6;
          transform: translateY(-1px);
        }
        .seo-cta-secondary-inverse {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background-color: transparent;
          color: #FAFAFA;
          border: 1px solid rgba(250, 250, 250, 0.38);
          border-radius: 9999px;
          padding: 14px 24px;
          font-size: 14.5px;
          font-weight: 600;
          line-height: 1;
          white-space: nowrap;
          text-decoration: none;
          transition: background-color 180ms ease, border-color 180ms ease;
        }
        .seo-cta-secondary-inverse:hover {
          background-color: rgba(255, 255, 255, 0.08);
          border-color: rgba(250, 250, 250, 0.72);
        }
        @media (max-width: 639px) {
          .seo-cta-row {
            gap: 8px;
          }
          .seo-cta-primary,
          .seo-cta-secondary,
          .seo-cta-primary-inverse,
          .seo-cta-secondary-inverse {
            flex: 1 1 0;
            min-width: 0;
            padding: 12px 10px;
            font-size: 12px;
            min-height: 44px;
            gap: 5px;
          }
        }
        @media (max-width: 379px) {
          .seo-cta-primary,
          .seo-cta-secondary,
          .seo-cta-primary-inverse,
          .seo-cta-secondary-inverse {
            padding: 11px 8px;
            font-size: 11px;
          }
        }
      `}</style>

      {/* ════════════════════════════════════════════════════════════════
          1. HERO ÉDITORIAL CLAIR (V3)
      ════════════════════════════════════════════════════════════════ */}
      <section className="pt-24 sm:pt-28 pb-12 sm:pb-16 border-b border-[#E5E7EB] bg-[#FAFAFA]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12">
          {/* Fil d'Ariane SEO */}
          <nav
            aria-label="Fil d’Ariane"
            className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280] mb-6"
          >
            <Link to={getRoute.home()} className="hover:text-[#191970] transition-colors">
              Accueil
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
            <Link to={getRoute.acces()} className="hover:text-[#191970] transition-colors">
              MIDEESSI ACCÈS
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-[#9CA3AF]" />
            <span className="text-[#111111] font-medium">{page.breadcrumbLabel}</span>
          </nav>

          <div className="max-w-3xl">
            <div className="mb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#4B5563]">
                {page.eyebrow}
              </span>
              <div className="mt-2 h-[2px] w-5 bg-[#FFD700]" />
            </div>

            <h1
              className="font-bold text-[#111111] tracking-[-0.03em]"
              style={{ fontSize: 'clamp(28px, 4.4vw, 48px)', lineHeight: 1.1 }}
            >
              <span>{page.heroTitle} </span>
              <span className="text-[#191970]">{page.heroAccent}</span>
            </h1>

            <p className="mt-5 text-sm sm:text-base lg:text-[17px] leading-[1.7] text-[#4B5563] max-w-2xl">
              {page.heroSubtitle}
            </p>

            {/* Double CTA strictement sur une seule ligne mobile */}
            <div className="mt-7 seo-cta-row sm:w-auto sm:inline-flex">
              <a
                href={heroWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleWhatsAppClick('hero')}
                className="seo-cta-primary"
              >
                <MessageCircle className="w-4 h-4 hidden min-[420px]:inline-block shrink-0" />
                <span>Discuter sur WhatsApp</span>
              </a>
              <Link to={getRoute.acces()} className="seo-cta-secondary">
                <span>Voir l’offre ACCÈS</span>
                <ArrowRight className="w-4 h-4 hidden min-[420px]:inline-block shrink-0" />
              </Link>
            </div>

            <p className="mt-3.5 text-xs text-[#6B7280]">
              Réponse directe sur WhatsApp ({MIDEESSI_COMPANY_PROOF.whatsappDisplay}) · Bureau physique à Zogbo, Cotonou ·{' '}
              <Link
                to={page.contractHref}
                className="text-[#191970] font-medium underline underline-offset-4 hover:text-[#111111]"
              >
                Consulter les conditions contractuelles
              </Link>
            </p>
          </div>

          {/* 3 Repères clés chiffrés */}
          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {page.highlights.map((item) => (
              <div
                key={item.label}
                className="bg-white border border-[#E5E7EB] rounded-2xl p-5 sm:p-6"
              >
                <div className="text-xs font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                  {item.label}
                </div>
                <div className="mt-2 text-lg sm:text-xl font-bold text-[#191970]">
                  {item.value}
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#4B5563]">
                  {item.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          2. LIVRABLES CONCRETS
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Périmètre livré
            </span>
            <h2
              className="mt-2 font-bold text-[#111111] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(23px, 3vw, 34px)', lineHeight: 1.18 }}
            >
              {page.deliverablesTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {page.deliverablesSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {page.deliverables.map((item) => (
              <div
                key={item.title}
                className="bg-[#FAFAFA] border border-[#E5E7EB] rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#191970] mt-1 shrink-0" />
                    <h3 className="text-base font-semibold text-[#111111] leading-snug">
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          3. MODALITÉS DE RÈGLEMENT (COMPTANT VS MIDEESSI ACCÈS / JALONS)
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-20 bg-[#FAFAFA] border-b border-[#E5E7EB]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Tarifs & Modalités en FCFA
            </span>
            <h2
              className="mt-2 font-bold text-[#111111] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(23px, 3vw, 34px)', lineHeight: 1.18 }}
            >
              {page.pricingTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {page.pricingSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {page.paymentOptions.map((opt) => (
              <div
                key={opt.title}
                className="bg-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between"
                style={{
                  border: opt.highlighted ? '1.5px solid #191970' : '1px solid #E5E7EB',
                }}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#191970]">
                      {opt.badge}
                    </span>
                    {opt.highlighted && <div className="h-[2px] w-6 bg-[#FFD700]" />}
                  </div>

                  <h3 className="mt-2.5 text-xl font-bold text-[#111111]">{opt.title}</h3>
                  <div className="mt-3 text-2xl sm:text-[28px] font-bold text-[#191970] tracking-[-0.02em]">
                    {opt.priceHeadline}
                  </div>
                  <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                    {opt.scheduleLine}
                  </p>
                  <p className="mt-3 pt-3 border-t border-[#E5E7EB] text-xs font-medium text-[#111111]">
                    {opt.identityRule}
                  </p>

                  <ul className="mt-5 space-y-2.5">
                    {opt.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5 text-sm text-[#4B5563]">
                        <Check className="w-4 h-4 text-[#191970] mt-0.5 shrink-0" />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 pt-5 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={opt.ctaTo}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#191970] hover:text-[#111111] transition-colors"
                  >
                    <span>{opt.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <a
                    href={midWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWhatsAppClick('pricing')}
                    className="text-xs font-medium text-[#4B5563] hover:text-[#191970] underline underline-offset-4"
                  >
                    Poser une question sur WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-[#6B7280] leading-relaxed max-w-3xl">
            Clause de transparence : les montants affichés correspondent aux périmètres standards. En cas de fonctionnalités additionnelles (multilingue, réservation en ligne, espace membres avancé, intégrations API spécifiques), MIDEESSI TECH S.A.R.L. confirme par écrit le devis définitif avant tout encaissement. Maintenance mensuelle optionnelle disponible après livraison : 15 000 / 25 000 / 45 000 FCFA/mois.
          </p>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          4. SECTEURS & CAS D'USAGE AU BÉNIN
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Cas d’usage terrain
            </span>
            <h2
              className="mt-2 font-bold text-[#111111] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(23px, 3vw, 34px)', lineHeight: 1.18 }}
            >
              {page.sectorsTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#4B5563] leading-relaxed">
              {page.sectorsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {page.sectors.map((item) => (
              <article
                key={item.sector}
                className="bg-[#FAFAFA] border border-[#E5E7EB] rounded-2xl p-6 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base sm:text-lg font-bold text-[#111111]">
                    {item.sector}
                  </h3>
                  <span className="text-xs text-[#6B7280]">{item.locationExample}</span>
                </div>
                <div className="space-y-2 text-sm text-[#4B5563] leading-relaxed">
                  <p>
                    <strong className="text-[#111111] font-semibold">Enjeu : </strong>
                    {item.need}
                  </p>
                  <p>
                    <strong className="text-[#111111] font-semibold">Solution livrée : </strong>
                    {item.solution}
                  </p>
                  <p className="pt-2 border-t border-[#E5E7EB] text-[#191970] font-medium">
                    Résultat visé : {item.outcome}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          5. MÉTHODE EN 4 ÉTAPES + COUVERTURE LOCALE BÉNIN
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-20 bg-[#FAFAFA] border-b border-[#E5E7EB]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Méthode d’exécution
            </span>
            <h2
              className="mt-2 font-bold text-[#111111] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(23px, 3vw, 34px)', lineHeight: 1.18 }}
            >
              {page.processTitle}
            </h2>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {page.processSteps.map((step) => (
                <div
                  key={step.step}
                  className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[#191970]">
                      <span>ÉTAPE {step.step}</span>
                      <span className="text-[#6B7280] font-medium">{step.duration}</span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-[#111111] leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4B5563]">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Zone d'intervention + Preuves S.A.R.L. Zogbo */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#191970]">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>Zones couvertes au Bénin</span>
              </div>
              <h3 className="mt-2.5 text-lg sm:text-xl font-bold text-[#111111]">
                {page.localCoverageTitle}
              </h3>
              <p className="mt-2.5 text-sm text-[#4B5563] leading-relaxed">
                {page.localCoverageIntro}
              </p>
              <ul className="mt-4 space-y-2">
                {page.coveredZones.map((zone) => (
                  <li key={zone} className="flex items-start gap-2 text-sm text-[#111111]">
                    <Check className="w-4 h-4 text-[#191970] mt-0.5 shrink-0" />
                    <span>{zone}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#191970]">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>Entreprise immatriculée à Cotonou</span>
                </div>
                <h3 className="mt-2.5 text-lg sm:text-xl font-bold text-[#111111]">
                  {MIDEESSI_COMPANY_PROOF.legalName}
                </h3>
                <dl className="mt-4 space-y-2 text-sm text-[#4B5563]">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[#111111]">Siège social :</dt>
                    <dd>{MIDEESSI_COMPANY_PROOF.addressShort}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[#111111]">Capital social :</dt>
                    <dd>{MIDEESSI_COMPANY_PROOF.capital}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[#111111]">RCCM / IFU :</dt>
                    <dd>
                      {MIDEESSI_COMPANY_PROOF.rccm} · IFU {MIDEESSI_COMPANY_PROOF.ifu}
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[#111111]">Gérant :</dt>
                    <dd>{MIDEESSI_COMPANY_PROOF.manager}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[#111111]">Contact direct :</dt>
                    <dd>
                      WhatsApp {MIDEESSI_COMPANY_PROOF.whatsappDisplay} · Standard{' '}
                      {MIDEESSI_COMPANY_PROOF.phoneDisplay}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5563]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#111111]">
                  <ShieldCheck className="w-4 h-4 text-[#191970] shrink-0" />
                  {MIDEESSI_COMPANY_PROOF.billingNote}
                </span>
                <div className="flex items-center gap-4">
                  <Link
                    to={getRoute.legal()}
                    className="text-[#191970] font-semibold hover:underline"
                  >
                    Mentions légales & APDP
                  </Link>
                  <a
                    href={heroWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWhatsAppClick('company')}
                    className="text-[#191970] font-semibold hover:underline"
                  >
                    WhatsApp bureau
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          6. FAQ LOCALE BÉNIN
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-3xl mx-auto px-5 sm:px-8">
          <div className="mb-8">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Questions fréquentes
            </span>
            <h2
              className="mt-2 font-bold text-[#111111] tracking-[-0.02em]"
              style={{ fontSize: 'clamp(22px, 3vw, 32px)', lineHeight: 1.18 }}
            >
              {page.faqTitle}
            </h2>
            <p className="mt-2 text-sm text-[#4B5563]">{page.faqSubtitle}</p>
          </div>

          <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
            {page.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.question} className="py-4 sm:py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-[#111111]"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 shrink-0 text-[#191970]" />
                    ) : (
                      <Plus className="w-4 h-4 shrink-0 text-[#6B7280]" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════════════
          7. MAILLAGE INTERNE SEO + BANDEAU FINAL WHATSAPP-FIRST
      ════════════════════════════════════════════════════════════════ */}
      <section className="py-14 sm:py-16 bg-[#FAFAFA]">
        <div className="max-w-[1140px] mx-auto px-5 sm:px-8 lg:px-12 space-y-12">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
              Autres solutions MIDEESSI Web au Bénin
            </span>
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
              {page.relatedLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group bg-white border border-[#E5E7EB] hover:border-[#191970] rounded-2xl p-5 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#191970]">{item.tag}</div>
                    <h3 className="mt-2 text-base font-bold text-[#111111] group-hover:text-[#191970] transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#191970]">
                    <span>Consulter la page</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Bandeau conversion final */}
          <div className="bg-[#191970] text-[#FAFAFA] rounded-2xl p-6 sm:p-10 lg:p-12">
            <div className="max-w-2xl">
              <div className="h-[2px] w-6 bg-[#FFD700] mb-4" />
              <h2
                className="font-bold text-white tracking-[-0.02em]"
                style={{ fontSize: 'clamp(22px, 3.2vw, 34px)', lineHeight: 1.15 }}
              >
                {page.bottomCtaTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
                {page.bottomCtaSubtitle}
              </p>

              <div className="mt-6 seo-cta-row sm:w-auto sm:inline-flex">
                <a
                  href={bottomWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleWhatsAppClick('bottom')}
                  className="seo-cta-primary-inverse"
                >
                  <MessageCircle className="w-4 h-4 hidden min-[420px]:inline-block shrink-0" />
                  <span>Discuter sur WhatsApp</span>
                </a>
                <Link to={getRoute.acces()} className="seo-cta-secondary-inverse">
                  <span>Voir l’offre ACCÈS</span>
                  <ArrowRight className="w-4 h-4 hidden min-[420px]:inline-block shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
