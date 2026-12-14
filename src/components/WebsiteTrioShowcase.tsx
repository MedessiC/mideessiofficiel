import { useEffect, useRef, useState } from 'react';

type DeviceKind = 'laptop' | 'tablet' | 'phone';

function WebsiteSilhouette({ device }: { device: DeviceKind }) {
  const isLaptop = device === 'laptop';
  const isTablet = device === 'tablet';
  const isPhone = device === 'phone';

  return (
    <div className="w-full h-full bg-white flex flex-col justify-between overflow-hidden">
      {/* Mini navbar claire du site client */}
      <div
        className={`flex items-center justify-between shrink-0 bg-white ${isPhone ? 'wtrio-phone-topbar' : ''}`}
        style={{
          padding: isLaptop ? '5px 10px' : isTablet ? '4px 8px' : undefined,
          borderBottom: '1px solid #F1F5F9',
        }}
      >
        <div
          className={`flex items-center min-w-0 ${isPhone ? 'wtrio-phone-brand' : 'gap-1'}`}
        >
          <span
            className={`rounded-sm shrink-0 ${isPhone ? 'wtrio-phone-dot' : ''}`}
            style={{
              width: isLaptop ? '7px' : isTablet ? '6px' : undefined,
              height: isLaptop ? '7px' : isTablet ? '6px' : undefined,
              backgroundColor: '#191970',
            }}
          />
          <span
            className={`font-bold whitespace-nowrap ${isPhone ? 'wtrio-phone-domain' : 'truncate'}`}
            style={{
              fontSize: isLaptop ? '7px' : isTablet ? '6px' : undefined,
              color: '#191970',
              letterSpacing: isPhone ? undefined : '-0.02em',
            }}
          >
            votrebusiness.bj
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isLaptop && (
            <>
              <span className="rounded-full bg-[#CBD5E1]" style={{ width: '14px', height: '2.5px' }} />
              <span className="rounded-full bg-[#CBD5E1]" style={{ width: '12px', height: '2.5px' }} />
              <span className="rounded-full bg-[#191970]" style={{ width: '16px', height: '3px' }} />
            </>
          )}
          {!isLaptop && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: isPhone ? '1px' : '1.5px' }}>
              <span className="block rounded-full bg-[#191970]" style={{ width: isTablet ? '9px' : '5px', height: isTablet ? '1.5px' : '1.2px' }} />
              <span className="block rounded-full bg-[#191970]" style={{ width: isTablet ? '9px' : '5px', height: isTablet ? '1.5px' : '1.2px' }} />
            </div>
          )}
        </div>
      </div>

      {/* Section Hero Bleu Minuit du site silhouette (identique à la référence) */}
      <div
        className="flex-1 flex flex-col justify-center"
        style={{
          padding: isLaptop ? '10px 12px' : isTablet ? '8px 8px' : '6px 6px',
          background: 'linear-gradient(135deg, #101A5C 0%, #191970 55%, #0D1242 100%)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0" style={{ display: 'flex', flexDirection: 'column', gap: isPhone ? '3px' : '4px' }}>
            <span className="block rounded-full bg-white" style={{ width: '82%', height: isLaptop ? '5px' : isTablet ? '4px' : '3px' }} />
            <span className="block rounded-full bg-white" style={{ width: '64%', height: isLaptop ? '5px' : isTablet ? '4px' : '3px' }} />
            <span
              className="block rounded-full"
              style={{ width: '74%', height: isLaptop ? '3px' : '2.5px', backgroundColor: 'rgba(255,255,255,0.55)', marginTop: '1px' }}
            />
            <div style={{ paddingTop: isPhone ? '2px' : '3px' }}>
              <span
                className="block rounded-sm"
                style={{
                  width: isLaptop ? '40px' : isTablet ? '32px' : '22px',
                  height: isLaptop ? '9px' : isTablet ? '7px' : '5px',
                  backgroundColor: '#FFD700',
                }}
              />
            </div>
          </div>

          {isLaptop && (
            <div
              className="rounded-md shrink-0 relative overflow-hidden"
              style={{
                width: '68px',
                height: '44px',
                background: 'linear-gradient(145deg, rgba(59,130,246,0.28), rgba(15,23,42,0.75))',
                border: '1px solid rgba(255,255,255,0.2)',
                padding: '5px',
              }}
            >
              <span className="block rounded-full bg-[#FFD700] mb-1.5" style={{ width: '16px', height: '2.5px' }} />
              <span className="block rounded-full bg-white/50 mb-1" style={{ width: '44px', height: '2px' }} />
              <span className="block rounded-full bg-white/35" style={{ width: '32px', height: '2px' }} />
            </div>
          )}
        </div>
      </div>

      {/* Section Services blanche en bas : 3 colonnes PC · liste verticale Tablette/Mobile */}
      <div
        className="bg-white shrink-0"
        style={{ padding: isLaptop ? '8px 10px' : isTablet ? '7px 8px' : '5px 5px' }}
      >
        <span
          className="block rounded-full bg-[#111827]"
          style={{ width: isLaptop ? '56px' : '38px', height: isLaptop ? '3.5px' : '3px', marginBottom: isLaptop ? '6px' : '4px' }}
        />

        {isLaptop ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
            {['#EA580C', '#EAB308', '#38BDF8'].map((dot, idx) => (
              <div
                key={idx}
                className="rounded border border-[#E5E7EB] bg-[#FAFAFA]"
                style={{ padding: '5px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}
              >
                <span className="rounded-sm" style={{ width: '10px', height: '10px', backgroundColor: dot, opacity: 0.88 }} />
                <span className="rounded-full bg-[#94A3B8]" style={{ width: '28px', height: '2px' }} />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: isTablet ? '4px' : '3px' }}>
            {(isTablet ? ['#EA580C', '#EAB308', '#38BDF8'] : ['#EA580C', '#EAB308']).map((dot, idx) => (
              <div
                key={idx}
                className="rounded border border-[#E5E7EB] bg-[#FAFAFA] flex items-center gap-1.5"
                style={{ padding: isTablet ? '4px 5px' : '3px 4px' }}
              >
                <span className="rounded-sm shrink-0" style={{ width: isTablet ? '8px' : '6px', height: isTablet ? '8px' : '6px', backgroundColor: dot, opacity: 0.88 }} />
                <div className="flex-1 space-y-1">
                  <span className="block rounded-full bg-[#475569]" style={{ width: '68%', height: '2px' }} />
                  <span className="block rounded-full bg-[#CBD5E1]" style={{ width: '48%', height: '1.5px' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Trio matériel réaliste aligné exactement comme l'image de référence :
 * MacBook Pro à gauche · Tablette côte à côte à droite · Smartphone devant entre les deux.
 * Transition fluide droite → gauche avec profondeur (1 seul cycle au scroll).
 */
export function WebsiteTrioShowcase() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) setEntered(true);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || reducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.18 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const active = entered || reducedMotion;

  return (
    <div
      ref={stageRef}
      className="wtrio-stage select-none"
      aria-label="Aperçu réaliste de votrebusiness.bj sur ordinateur portable, tablette et smartphone"
    >
      <style>{`
        .wtrio-stage {
          position: relative;
          width: 100%;
          max-width: 344px;
          height: 196px;
          margin: 0 auto;
          overflow: visible;
          perspective: 1200px;
        }

        /* 1) MACBOOK PRO (Gauche — châssis aluminium + écran) */
        .wtrio-laptop {
          position: absolute;
          left: 0;
          bottom: 10px;
          width: 230px;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: center;
        }
        .wtrio-laptop-lid {
          width: 204px;
          height: 142px;
          padding: 5px 5px 6px;
          border-radius: 9px 9px 2px 2px;
          background: linear-gradient(155deg, #1E2430 0%, #090C14 60%, #05070D 100%);
          border: 1px solid rgba(148, 163, 184, 0.35);
          box-shadow: 0 18px 38px rgba(15, 23, 42, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.22);
          position: relative;
        }
        .wtrio-laptop-screen {
          width: 100%;
          height: 100%;
          border-radius: 5px;
          overflow: hidden;
          position: relative;
        }
        .wtrio-laptop-base {
          width: 230px;
          height: 9px;
          border-radius: 2px 2px 7px 7px;
          background: linear-gradient(180deg, #E2E8F0 0%, #CBD5E1 48%, #94A3B8 100%);
          box-shadow: 0 6px 14px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9);
          position: relative;
        }
        .wtrio-laptop-notch {
          position: absolute;
          left: 50%;
          top: 0;
          transform: translateX(-50%);
          width: 30px;
          height: 2.5px;
          border-radius: 0 0 3px 3px;
          background: #94A3B8;
        }

        /* 2) TABLETTE (Droite — posée proprement à côté du PC) */
        .wtrio-tablet {
          position: absolute;
          right: 0;
          bottom: 10px;
          z-index: 20;
        }
        .wtrio-tablet-bezel {
          width: 102px;
          height: 144px;
          padding: 4.5px;
          border-radius: 10px;
          background: linear-gradient(160deg, #1C202B 0%, #090B12 65%, #05070C 100%);
          border: 1px solid rgba(148, 163, 184, 0.4);
          box-shadow: 0 18px 36px rgba(15, 23, 42, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.2);
          position: relative;
        }
        .wtrio-tablet-screen {
          width: 100%;
          height: 100%;
          border-radius: 6px;
          overflow: hidden;
          position: relative;
        }

        /* 3) SMARTPHONE (Avant-centre — posé devant la jonction PC / Tablette) */
        .wtrio-phone {
          position: absolute;
          left: 194px;
          bottom: 3px;
          z-index: 30;
        }
        .wtrio-phone-bezel {
          width: 58px;
          height: 116px;
          padding: 3.5px;
          border-radius: 12px;
          background: linear-gradient(160deg, #1E2433 0%, #090C14 65%, #05070D 100%);
          border: 1px solid rgba(148, 163, 184, 0.48);
          box-shadow: 0 20px 42px rgba(15, 23, 42, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.24);
          position: relative;
        }
        .wtrio-phone-screen {
          width: 100%;
          height: 100%;
          border-radius: 9px;
          overflow: hidden;
          position: relative;
        }
        .wtrio-phone-island {
          position: absolute;
          left: 50%;
          top: 5.5px;
          transform: translateX(-50%);
          width: 17px;
          height: 3.5px;
          border-radius: 999px;
          background-color: #05070D;
          z-index: 4;
        }
        .wtrio-phone-topbar {
          padding: 8px 3px 3px;
        }
        .wtrio-phone-brand {
          gap: 2px;
        }
        .wtrio-phone-dot {
          width: 3px;
          height: 3px;
        }
        .wtrio-phone-domain {
          font-size: 3.7px;
          letter-spacing: -0.03em;
          line-height: 1;
        }

        /* Desktop >= 768px — dimensions alignées côte à côte comme la référence */
        @media (min-width: 768px) {
          .wtrio-stage {
            max-width: 528px;
            height: 292px;
            margin: 0 0 0 auto;
          }
          .wtrio-laptop {
            width: 356px;
            bottom: 14px;
          }
          .wtrio-laptop-lid {
            width: 316px;
            height: 224px;
            padding: 7px 7px 9px;
            border-radius: 13px 13px 3px 3px;
          }
          .wtrio-laptop-screen {
            border-radius: 7px;
          }
          .wtrio-laptop-base {
            width: 356px;
            height: 13px;
            border-radius: 3px 3px 10px 10px;
          }
          .wtrio-laptop-notch {
            width: 46px;
            height: 3.5px;
          }
          .wtrio-tablet {
            bottom: 14px;
          }
          .wtrio-tablet-bezel {
            width: 158px;
            height: 214px;
            padding: 6.5px;
            border-radius: 14px;
          }
          .wtrio-tablet-screen {
            border-radius: 9px;
          }
          .wtrio-phone {
            left: 300px;
            bottom: 4px;
          }
          .wtrio-phone-bezel {
            width: 88px;
            height: 178px;
            padding: 5px;
            border-radius: 17px;
          }
          .wtrio-phone-screen {
            border-radius: 13px;
          }
          .wtrio-phone-island {
            top: 8px;
            width: 26px;
            height: 5px;
          }
          .wtrio-phone-topbar {
            padding: 12px 5px 4px;
          }
          .wtrio-phone-brand {
            gap: 3px;
          }
          .wtrio-phone-dot {
            width: 4.5px;
            height: 4.5px;
          }
          .wtrio-phone-domain {
            font-size: 5px;
            letter-spacing: -0.02em;
          }
        }

        /* Transition fluide séquentielle droite -> gauche avec profondeur */
        @keyframes wtrioGlideLaptop {
          0%   { opacity: 0; transform: translate3d(76px, 10px, 0) scale(0.95); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes wtrioGlideTablet {
          0%   { opacity: 0; transform: translate3d(88px, 14px, 0) scale(0.94); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes wtrioGlidePhone {
          0%   { opacity: 0; transform: translate3d(68px, 24px, 0) scale(0.92); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }

        .wtrio-idle {
          opacity: 0;
        }
        .wtrio-enter-laptop {
          animation: wtrioGlideLaptop 950ms cubic-bezier(0.16, 1, 0.3, 1) 60ms both;
        }
        .wtrio-enter-tablet {
          animation: wtrioGlideTablet 920ms cubic-bezier(0.16, 1, 0.3, 1) 280ms both;
        }
        .wtrio-enter-phone {
          animation: wtrioGlidePhone 880ms cubic-bezier(0.16, 1, 0.3, 1) 500ms both;
        }

        @media (prefers-reduced-motion: reduce) {
          .wtrio-idle,
          .wtrio-enter-laptop,
          .wtrio-enter-tablet,
          .wtrio-enter-phone {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Ombre de contact douce continue sous les 3 appareils */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          left: '2%',
          right: '2%',
          bottom: '4px',
          height: '12px',
          borderRadius: '999px',
          background: 'radial-gradient(ellipse at center, rgba(15, 23, 42, 0.22) 0%, rgba(15, 23, 42, 0.08) 58%, transparent 80%)',
          filter: 'blur(5px)',
          opacity: active ? 1 : 0,
          transition: 'opacity 700ms ease 250ms',
        }}
      />

      {/* 1) PC Portable (Gauche — arrive en premier de droite à gauche) */}
      <div className={`wtrio-laptop ${active ? (reducedMotion ? '' : 'wtrio-enter-laptop') : 'wtrio-idle'}`}>
        <div className="wtrio-laptop-lid">
          <span
            aria-hidden="true"
            className="absolute left-1/2 -translate-x-1/2 rounded-full"
            style={{ top: '2px', width: '3px', height: '3px', backgroundColor: '#475569' }}
          />
          <div className="wtrio-laptop-screen">
            <WebsiteSilhouette device="laptop" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'linear-gradient(125deg, rgba(255, 255, 255, 0.1) 0%, transparent 38%)' }}
            />
          </div>
        </div>
        <div className="wtrio-laptop-base">
          <div aria-hidden="true" className="wtrio-laptop-notch" />
        </div>
      </div>

      {/* 2) Tablette (Droite — glisse proprement à côté du PC) */}
      <div className={`wtrio-tablet ${active ? (reducedMotion ? '' : 'wtrio-enter-tablet') : 'wtrio-idle'}`}>
        <div className="wtrio-tablet-bezel">
          <span
            aria-hidden="true"
            className="absolute left-1/2 -translate-x-1/2 rounded-full"
            style={{ top: '2px', width: '3px', height: '3px', backgroundColor: '#475569' }}
          />
          <div className="wtrio-tablet-screen">
            <WebsiteSilhouette device="tablet" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'linear-gradient(125deg, rgba(255, 255, 255, 0.12) 0%, transparent 40%)' }}
            />
          </div>
        </div>
      </div>

      {/* 3) Smartphone (Centre-avant — arrive en 3e entre PC et Tablette) */}
      <div className={`wtrio-phone ${active ? (reducedMotion ? '' : 'wtrio-enter-phone') : 'wtrio-idle'}`}>
        <div className="wtrio-phone-bezel">
          <div aria-hidden="true" className="wtrio-phone-island" />
          <div className="wtrio-phone-screen">
            <WebsiteSilhouette device="phone" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'linear-gradient(125deg, rgba(255, 255, 255, 0.14) 0%, transparent 42%)' }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
