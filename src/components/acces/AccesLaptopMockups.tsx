import type { AccesHeroSlug } from '../../data/accesOffer';

export function AccesPrototypeScreen({ slug }: { slug: AccesHeroSlug }) {
  if (slug === 'e-commerce') {
    return (
      <div
        style={{
          width: 860,
          height: 538,
          background: '#FAF7F2',
          color: '#1C1917',
          fontFamily: "Georgia, 'Times New Roman', serif",
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
        }}
      >
        <div
          style={{
            background: '#1C1917',
            color: '#FAF7F2',
            padding: '6px 28px',
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: 'sans-serif',
            fontSize: 11,
            letterSpacing: '0.06em',
          }}
        >
          <span>EXPÉDITION EXPRESS COTONOU EN 24H</span>
          <span style={{ color: '#FDBA74' }}>MTN MOMO · MOOV MONEY · WAVE</span>
        </div>

        <div
          style={{
            padding: '14px 28px',
            borderBottom: '1px solid #E7E5E4',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#FAF7F2',
          }}
        >
          <div style={{ display: 'flex', gap: 22, fontFamily: 'sans-serif', fontSize: 12, fontWeight: 600, color: '#57534E' }}>
            <span style={{ color: '#1C1917', borderBottom: '1.5px solid #9A3412', paddingBottom: 2 }}>Nouveautés</span>
            <span>Prêt-à-porter</span>
            <span>Maroquinerie</span>
          </div>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: '0.14em', color: '#1C1917' }}>ZINSOU</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: 'sans-serif', fontSize: 12 }}>
            <span style={{ color: '#57534E' }}>Rechercher</span>
            <span style={{ background: '#9A3412', color: '#FFFFFF', padding: '6px 14px', borderRadius: 9999, fontWeight: 600 }}>
              Panier · 2
            </span>
          </div>
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 22, padding: '22px 28px', overflow: 'hidden' }}>
          <div
            style={{
              position: 'relative',
              borderRadius: 16,
              overflow: 'hidden',
              background: 'linear-gradient(145deg, #292524 0%, #44403C 58%, #7C2D12 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: 24,
              color: '#FAF7F2',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span
                style={{
                  fontFamily: 'sans-serif',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  background: 'rgba(255,255,255,0.14)',
                  padding: '5px 10px',
                  borderRadius: 9999,
                }}
              >
                CAPSULE SOLAIRE
              </span>
              <span style={{ fontFamily: 'sans-serif', fontSize: 11, color: '#FED7AA' }}>Collection 2026</span>
            </div>

            <svg viewBox="0 0 320 155" style={{ width: '100%', height: 145 }}>
              <defs>
                <radialGradient id="accesBagHalo" cx="50%" cy="55%" r="50%">
                  <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#FDBA74" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="160" cy="134" rx="108" ry="14" fill="url(#accesBagHalo)" />
              <path d="M122 54 C122 24, 198 24, 198 54" fill="none" stroke="#E7D3B8" strokeWidth="6" strokeLinecap="round" />
              <rect x="92" y="52" width="136" height="82" rx="12" fill="#B45309" stroke="#FDE68A" strokeWidth="1.5" />
              <path d="M92 68 L160 94 L228 68 L228 56 C228 52 224 50 220 50 L100 50 C96 50 92 52 92 56 Z" fill="#92400E" />
              <rect x="150" y="86" width="20" height="12" rx="3" fill="#FDE68A" />
              <circle cx="160" cy="92" r="2.2" fill="#78350F" />
            </svg>

            <div>
              <div style={{ fontSize: 27, lineHeight: 1.08, fontWeight: 700 }}>
                L’artisanat béninois taillé pour le quotidien.
              </div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12, fontFamily: 'sans-serif' }}>
                <span style={{ background: '#FAF7F2', color: '#1C1917', fontSize: 12, fontWeight: 700, padding: '9px 18px', borderRadius: 9999 }}>
                  Acheter la collection
                </span>
                <span style={{ fontSize: 12, color: '#FED7AA' }}>Livraison offerte dès 40 000 F</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: 'sans-serif' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, flex: 1 }}>
              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E7E5E4',
                  borderRadius: 14,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    height: 140,
                    borderRadius: 10,
                    background: '#F5EFE6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <span style={{ position: 'absolute', top: 8, left: 8, background: '#1C1917', color: '#FFFFFF', fontSize: 9, fontWeight: 700, padding: '3px 7px', borderRadius: 4 }}>
                    BEST-SELLER
                  </span>
                  <svg viewBox="0 0 120 110" style={{ width: 105, height: 95 }}>
                    <path d="M35 22 L48 16 L60 24 L72 16 L85 22 L98 44 L84 52 L78 40 L78 96 L42 96 L42 40 L36 52 L22 44 Z" fill="#D6C7B2" stroke="#78716C" strokeWidth="1.5" />
                    <line x1="60" y1="24" x2="60" y2="96" stroke="#A8A29E" strokeWidth="1" />
                  </svg>
                </div>
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 11, color: '#78716C' }}>Lin tissé main · ★ 4.9</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1C1917', marginTop: 2 }}>Chemise Ouidah Écru</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#9A3412' }}>28 500 F</span>
                    <span style={{ fontSize: 11, fontWeight: 700, background: '#1C1917', color: '#FFFFFF', padding: '4px 10px', borderRadius: 9999 }}>
                      + Panier
                    </span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E7E5E4',
                  borderRadius: 14,
                  padding: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  style={{
                    height: 140,
                    borderRadius: 10,
                    background: '#F3EDE4',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <span style={{ position: 'absolute', top: 8, left: 8, background: '#9A3412', color: '#FFFFFF', fontSize: 9, fontWeight: 700, padding: '3px 7px', borderRadius: 4 }}>
                    NOUVEAU
                  </span>
                  <svg viewBox="0 0 120 110" style={{ width: 105, height: 95 }}>
                    <ellipse cx="60" cy="86" rx="36" ry="9" fill="#D6D3D1" />
                    <path d="M26 78 C28 56, 52 54, 68 62 L94 72 C98 76, 94 84, 84 84 L32 84 C26 84, 24 81, 26 78 Z" fill="#7C2D12" />
                    <path d="M40 60 L54 44 L68 58" fill="#B45309" />
                  </svg>
                </div>
                <div style={{ marginTop: 8 }}>
                  <div style={{ fontSize: 11, color: '#78716C' }}>Cuir pleine fleur · ★ 5.0</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1C1917', marginTop: 2 }}>Mocassins Abomey</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color: '#9A3412' }}>45 000 F</span>
                    <span style={{ fontSize: 11, fontWeight: 700, background: '#1C1917', color: '#FFFFFF', padding: '4px 10px', borderRadius: 9999 }}>
                      + Panier
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E7E5E4',
                borderRadius: 12,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 11, color: '#78716C' }}>Commande WhatsApp &amp; Mobile Money intégrés</div>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#1C1917' }}>Encaissement instantané MTN · Moov · Wave</div>
              </div>
              <span style={{ background: '#9A3412', color: '#FFFFFF', fontSize: 12, fontWeight: 700, padding: '8px 14px', borderRadius: 8 }}>
                Payer 73 500 F
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'portfolio') {
    return (
      <div
        style={{
          width: 860,
          height: 538,
          background: '#0D0D0F',
          color: '#F4F1EA',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
        }}
      >
        <div
          style={{
            padding: '16px 32px',
            borderBottom: '1px solid rgba(244,241,234,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: '0.16em' }}>KORA STUDIO</span>
            <span style={{ fontSize: 11, color: '#C89B6E' }}>ARCHITECTURE · INTÉRIEURS</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24, fontSize: 12, color: 'rgba(244,241,234,0.7)' }}>
            <span style={{ color: '#F4F1EA' }}>Réalisations (14)</span>
            <span>Approche</span>
            <span style={{ border: '1px solid #C89B6E', color: '#C89B6E', padding: '6px 14px', fontWeight: 600 }}>
              Prendre rendez-vous
            </span>
          </div>
        </div>

        <div
          style={{
            padding: '20px 32px 16px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(244,241,234,0.12)',
          }}
        >
          <div style={{ maxWidth: 540 }}>
            <div style={{ fontSize: 11, letterSpacing: '0.2em', color: '#C89B6E', marginBottom: 6 }}>
              YÉMISI KORA — ARCHITECTE D.P.L.G.
            </div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: 32, lineHeight: 1.08, fontWeight: 400, color: '#F4F1EA' }}>
              Bâtir avec la terre, la lumière et le climat d’Afrique de l’Ouest.
            </div>
          </div>
          <div style={{ textAlign: 'right', fontSize: 12, color: 'rgba(244,241,234,0.62)' }}>
            <div>Cotonou · Abidjan · Dakar</div>
            <div style={{ color: '#C89B6E', fontWeight: 600, marginTop: 4 }}>Disponible pour nouveaux projets</div>
          </div>
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1.5fr 1fr', padding: '18px 32px 24px', gap: 18, overflow: 'hidden' }}>
          <div
            style={{
              position: 'relative',
              border: '1px solid rgba(244,241,234,0.14)',
              background: 'linear-gradient(180deg, #1E252B 0%, #111417 100%)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <svg viewBox="0 0 460 220" preserveAspectRatio="xMidYMid slice" style={{ width: '100%', height: '100%', position: 'absolute', inset: 0 }}>
              <defs>
                <linearGradient id="accesSkyWarm" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#27272A" />
                  <stop offset="65%" stopColor="#3F2E21" />
                  <stop offset="100%" stopColor="#18181B" />
                </linearGradient>
              </defs>
              <rect width="460" height="220" fill="url(#accesSkyWarm)" />
              <circle cx="355" cy="64" r="28" fill="#C89B6E" opacity="0.28" />
              <rect x="44" y="88" width="290" height="90" fill="#262629" />
              <rect x="30" y="76" width="320" height="14" fill="#D6D3D1" />
              <rect x="74" y="102" width="120" height="76" fill="#FDE68A" opacity="0.22" />
              <line x1="134" y1="102" x2="134" y2="178" stroke="#18181B" strokeWidth="3" />
              <rect x="215" y="102" width="90" height="76" fill="#18181B" />
              <rect x="44" y="182" width="350" height="24" fill="#1E3A3A" opacity="0.78" />
              <line x1="74" y1="194" x2="210" y2="194" stroke="#C89B6E" strokeWidth="1" opacity="0.5" />
            </svg>

            <div style={{ position: 'relative', zIndex: 2, padding: '14px 18px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ background: 'rgba(13,13,15,0.72)', border: '1px solid rgba(255,255,255,0.16)', padding: '4px 10px', fontSize: 10, letterSpacing: '0.12em' }}>
                PROJET VEDETTE · 01
              </span>
              <span style={{ fontSize: 11, color: '#C89B6E', fontWeight: 600 }}>640 m² · Résidentiel</span>
            </div>
            <div style={{ position: 'relative', zIndex: 2, padding: '16px 18px', background: 'linear-gradient(0deg, rgba(13,13,15,0.92), transparent)' }}>
              <div style={{ fontFamily: 'Georgia, serif', fontSize: 21, color: '#F4F1EA' }}>Villa Océan — Haie Vive, Cotonou</div>
              <div style={{ fontSize: 12, color: 'rgba(244,241,234,0.7)', marginTop: 2 }}>
                Béton banché, bois d’iroko &amp; ventilation naturelle
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ flex: 1, border: '1px solid rgba(244,241,234,0.14)', background: '#161619', padding: 16, display: 'flex', alignItems: 'center', gap: 14 }}>
              <svg viewBox="0 0 80 80" style={{ width: 74, height: 74, flexShrink: 0 }}>
                <rect width="80" height="80" fill="#231F20" />
                <path d="M16 74 L16 32 C16 18, 64 18, 64 32 L64 74 Z" fill="#9A3412" opacity="0.85" />
                <path d="M28 74 L28 38 C28 28, 52 28, 52 38 L52 74 Z" fill="#0D0D0F" />
              </svg>
              <div>
                <div style={{ fontSize: 10, color: '#C89B6E', letterSpacing: '0.12em' }}>02 · CULTURE</div>
                <div style={{ fontSize: 15, fontWeight: 700, marginTop: 2 }}>Pavillon Terre — Ouidah</div>
                <div style={{ fontSize: 11, color: 'rgba(244,241,234,0.65)', marginTop: 4 }}>
                  Galerie d’exposition en briques de latérite
                </div>
              </div>
            </div>

            <div style={{ flex: 1, border: '1px solid #C89B6E', background: 'rgba(200,155,110,0.08)', padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 10, color: '#C89B6E', letterSpacing: '0.14em', fontWeight: 700 }}>DOSSIER &amp; DISTINCTIONS</div>
              <div style={{ fontFamily: 'Georgia, serif', fontSize: 17, color: '#F4F1EA' }}>
                « Nommée Prix Jeune Architecture 2026 »
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                <span style={{ color: 'rgba(244,241,234,0.75)' }}>Télécharger le portfolio PDF</span>
                <span style={{ color: '#C89B6E', fontWeight: 700 }}>Découvrir</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (slug === 'vitrine') {
    return (
      <div
        style={{
          width: 860,
          height: 538,
          background: '#FFFFFF',
          color: '#111827',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          display: 'flex',
          flexDirection: 'column',
          textAlign: 'left',
        }}
      >
        <div style={{ padding: '15px 32px', borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 28, height: 28, background: '#0F3D2E', color: '#FDE68A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, borderRadius: 6 }}>
              S&amp;
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: '#0F3D2E', letterSpacing: '-0.02em' }}>SÈNAN &amp; ASSOCIÉS</div>
              <div style={{ fontSize: 10, color: '#6B7280' }}>Audit · Conseil Fiscal · Droit OHADA</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, fontSize: 12, fontWeight: 500, color: '#374151' }}>
            <span>Expertises</span>
            <span>L’équipe</span>
            <span>Honoraires</span>
            <span style={{ background: '#0F3D2E', color: '#FFFFFF', padding: '8px 16px', borderRadius: 9999, fontWeight: 600 }}>
              Demander un devis
            </span>
          </div>
        </div>

        <div style={{ padding: '28px 32px', display: 'grid', gridTemplateColumns: '1.25fr 0.9fr', gap: 26, alignItems: 'center', borderBottom: '1px solid #E5E7EB', background: '#FAFAFA' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#ECFDF5', color: '#065F46', padding: '5px 12px', borderRadius: 9999, fontSize: 11, fontWeight: 700, marginBottom: 12 }}>
              CABINET AGRÉÉ · COTONOU &amp; PARAKOU
            </div>
            <div style={{ fontSize: 31, fontWeight: 800, lineHeight: 1.12, letterSpacing: '-0.03em', color: '#111827' }}>
              Sécurisez la comptabilité et la fiscalité de votre entreprise.
            </div>
            <p style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.55, marginTop: 10, maxWidth: 440 }}>
              Création de SARL, tenue comptable mensuelle et défense fiscale pour dirigeants et PME au Bénin.
            </p>
            <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ background: '#0F3D2E', color: '#FFFFFF', padding: '10px 20px', borderRadius: 10, fontSize: 12, fontWeight: 700 }}>
                Prendre rendez-vous
              </span>
              <span style={{ background: '#FFFFFF', border: '1px solid #D1D5DB', color: '#111827', padding: '10px 18px', borderRadius: 10, fontSize: 12, fontWeight: 600 }}>
                Écrire sur WhatsApp
              </span>
            </div>
          </div>

          <div style={{ background: '#0F3D2E', color: '#FFFFFF', borderRadius: 18, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: 215 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#A7F3D0', fontWeight: 700, letterSpacing: '0.1em' }}>BILAN CABINET</span>
              <span style={{ width: 10, height: 10, borderRadius: 9999, background: '#34D399' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#FDE68A' }}>+180</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.78)' }}>PME suivies à l’année</div>
              </div>
              <div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#FFFFFF' }}>48h</div>
                <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.78)' }}>Délai création dossier</div>
              </div>
            </div>
            <div style={{ borderTop: '1px solid rgba(255,255,255,0.16)', paddingTop: 10, fontSize: 11, color: '#D1FAE5' }}>
              Réponse directe sous 24h ouvrées · Accompagnement bilingue
            </div>
          </div>
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', background: '#FFFFFF' }}>
          <div style={{ padding: '18px 24px', borderRight: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0F3D2E' }}>01 · CONSTITUTION</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Création SARL &amp; Statuts</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>Rédaction, immatriculation RCCM, IFU et pack démarrage complet.</div>
          </div>
          <div style={{ padding: '18px 24px', borderRight: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0F3D2E' }}>02 · GESTION</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Comptabilité &amp; Paie</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>Déclarations mensuelles CNSS, impôts et états financiers certifiés.</div>
          </div>
          <div style={{ padding: '18px 24px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0F3D2E' }}>03 · CONSEIL</div>
            <div style={{ fontSize: 14, fontWeight: 700, marginTop: 4 }}>Audit &amp; Conformité</div>
            <div style={{ fontSize: 11, color: '#6B7280', marginTop: 4 }}>Revue des contrats commerciaux et optimisation légale.</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: 860,
        height: 538,
        background: '#F1F5F9',
        color: '#0F172A',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
        display: 'flex',
        textAlign: 'left',
      }}
    >
      <div style={{ width: 190, background: '#0B1120', color: '#E2E8F0', padding: '18px 14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '0 6px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            <div style={{ width: 24, height: 24, borderRadius: 7, background: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12, color: '#FFFFFF' }}>
              F
            </div>
            <span style={{ fontSize: 14, fontWeight: 700, color: '#FFFFFF' }}>FinaPulse Ops</span>
          </div>
          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <div style={{ background: '#4F46E5', color: '#FFFFFF', padding: '8px 10px', borderRadius: 8, fontWeight: 600 }}>Vue d’ensemble</div>
            <div style={{ color: '#94A3B8', padding: '8px 10px' }}>Factures &amp; Devis</div>
            <div style={{ color: '#94A3B8', padding: '8px 10px', display: 'flex', justifyContent: 'space-between' }}>
              <span>Commandes</span>
              <span style={{ background: 'rgba(16,185,129,0.2)', color: '#34D399', padding: '1px 7px', borderRadius: 9999, fontSize: 10, fontWeight: 700 }}>12</span>
            </div>
            <div style={{ color: '#94A3B8', padding: '8px 10px' }}>Clients actifs</div>
            <div style={{ color: '#94A3B8', padding: '8px 10px' }}>Relances WhatsApp</div>
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 10, fontSize: 11 }}>
          <div style={{ color: '#94A3B8' }}>Synchronisation Cloud</div>
          <div style={{ color: '#34D399', fontWeight: 700, marginTop: 2 }}>● Temps réel actif</div>
        </div>
      </div>

      <div style={{ flex: 1, padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 16, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>Tableau de trésorerie</div>
            <div style={{ fontSize: 11, color: '#64748B' }}>Mise à jour automatique des paiements Mobile Money &amp; virements</div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ background: '#FFFFFF', border: '1px solid #CBD5E1', color: '#475569', padding: '7px 14px', borderRadius: 8, fontSize: 11 }}>Exporter PDF</span>
            <span style={{ background: '#4F46E5', color: '#FFFFFF', padding: '7px 14px', borderRadius: 8, fontSize: 11, fontWeight: 700 }}>+ Nouvelle facture</span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 14 }}>
            <div style={{ fontSize: 11, color: '#64748B' }}>Encaissements du mois</div>
            <div style={{ fontSize: 21, fontWeight: 800, color: '#0F172A', marginTop: 4 }}>4 820 000 F</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#059669', marginTop: 4 }}>+24,5 % vs mois dernier</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 14 }}>
            <div style={{ fontSize: 11, color: '#64748B' }}>Taux de recouvrement</div>
            <div style={{ fontSize: 21, fontWeight: 800, color: '#4F46E5', marginTop: 4 }}>94,2 %</div>
            <div style={{ fontSize: 11, color: '#64748B', marginTop: 4 }}>47 factures soldées sur 50</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 14 }}>
            <div style={{ fontSize: 11, color: '#64748B' }}>Relances automatisées</div>
            <div style={{ fontSize: 21, fontWeight: 800, color: '#0F172A', marginTop: 4 }}>3 dossiers</div>
            <div style={{ fontSize: 11, color: '#D97706', fontWeight: 600, marginTop: 4 }}>Envoyées via WhatsApp</div>
          </div>
        </div>

        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1.25fr 1fr', gap: 14, minHeight: 0 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>Croissance des revenus</span>
              <span style={{ fontSize: 11, color: '#4F46E5', fontWeight: 600 }}>6 derniers mois</span>
            </div>
            <svg viewBox="0 0 340 135" style={{ width: '100%', height: 145 }}>
              <defs>
                <linearGradient id="accesIndigoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
                </linearGradient>
              </defs>
              <line x1="10" y1="30" x2="330" y2="30" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="10" y1="70" x2="330" y2="70" stroke="#F1F5F9" strokeWidth="1" />
              <line x1="10" y1="110" x2="330" y2="110" stroke="#E2E8F0" strokeWidth="1" />
              <path d="M16 105 C60 96, 85 78, 128 82 C168 86, 196 42, 238 48 C275 54, 300 22, 326 18 L326 112 L16 112 Z" fill="url(#accesIndigoArea)" />
              <path d="M16 105 C60 96, 85 78, 128 82 C168 86, 196 42, 238 48 C275 54, 300 22, 326 18" fill="none" stroke="#4F46E5" strokeWidth="3" strokeLinecap="round" />
              <circle cx="128" cy="82" r="4" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2.5" />
              <circle cx="238" cy="48" r="4" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="2.5" />
              <circle cx="326" cy="18" r="5" fill="#4F46E5" />
            </svg>
          </div>

          <div style={{ background: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700 }}>Derniers encaissements</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 7, borderBottom: '1px solid #F1F5F9' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Pharmacie Akpakpa</div>
                  <div style={{ color: '#64748B', fontSize: 10 }}>MTN MoMo · Aujourd’hui</div>
                </div>
                <span style={{ background: '#DCFCE7', color: '#166534', fontWeight: 700, padding: '3px 8px', borderRadius: 9999 }}>+185 000 F</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 7, borderBottom: '1px solid #F1F5F9' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Transit Atlantique</div>
                  <div style={{ color: '#64748B', fontSize: 10 }}>Virement · Hier</div>
                </div>
                <span style={{ background: '#DCFCE7', color: '#166534', fontWeight: 700, padding: '3px 8px', borderRadius: 9999 }}>+420 000 F</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>Clinique Espoir</div>
                  <div style={{ color: '#64748B', fontSize: 10 }}>En attente · Relance J+2</div>
                </div>
                <span style={{ background: '#FEF3C7', color: '#92400E', fontWeight: 700, padding: '3px 8px', borderRadius: 9999 }}>150 000 F</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
