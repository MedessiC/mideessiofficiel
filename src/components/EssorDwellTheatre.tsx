import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface EssorDwellTheatreProps {
  chapter: 0 | 1 | 2 | 3;
  active: boolean;
  isMobile: boolean;
  frontHost?: HTMLDivElement | null;
  getSlotRect?: () => DOMRect | null;
  onRequestScreen: (screenIdx: number | null) => void;
  onCaptionChange?: (caption: string | null) => void;
}

interface OrbitTicketItem {
  tag: string;
  name: string;
  price: string;
}

const ORBIT_TICKETS: OrbitTicketItem[] = [
  { tag: 'PASS-01', name: 'CINÉ CHILL', price: '3 500 F' },
  { tag: 'VIP', name: 'SOIRÉE LIVE', price: '15 000 F' },
  { tag: 'STANDARD', name: 'FESTIVAL', price: '5 000 F' },
  { tag: 'DUO', name: 'PACK AMIS', price: '8 000 F' },
  { tag: 'EARLY', name: 'ACCÈS OR', price: '10 000 F' },
];

interface BillSpec {
  id: number;
  src: string;
  angle: number;
  speedScale: number;
  floorOffset: number;
  landRot: number;
  swayPhase: number;
}

const BILL_COUNT = 16;
const BILL_SPECS: BillSpec[] = Array.from({ length: BILL_COUNT }, (_, i) => {
  const frac = i / (BILL_COUNT - 1);
  return {
    id: i,
    src: i % 2 === 0 ? '/essor-screens/bill-10000.webp' : '/essor-screens/bill-5000.webp',
    angle: -Math.PI * 0.88 + frac * Math.PI * 0.76 + ((i % 3) - 1) * 0.08,
    speedScale: 0.84 + ((i * 7) % 5) * 0.09,
    floorOffset: ((i * 11) % 7) * 2.5 - 6,
    landRot: ((i * 13) % 9) * 6 - 24,
    swayPhase: i * 1.15,
  };
});

interface SparkSpec {
  id: number;
  color: string;
  angle: number;
  speed: number;
}

const SPARK_SPECS: SparkSpec[] = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  color: i % 2 === 0 ? '#FFD700' : '#38BDF8',
  angle: (i / 14) * Math.PI * 2,
  speed: 130 + (i % 4) * 35,
}));

export function EssorDwellTheatre({
  chapter,
  active,
  isMobile,
  frontHost,
  getSlotRect,
  onRequestScreen,
  onCaptionChange,
}: EssorDwellTheatreProps) {
  const [act, setAct] = useState<0 | 1 | 2 | 3>(0);
  const [s2Phase, setS2Phase] = useState<'idle' | 'grab' | 'drag' | 'done'>('idle');
  const [s3Phase, setS3Phase] = useState<'idle' | 'ops' | 'tap' | 'mtn'>('idle');
  const [s4Active, setS4Active] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const frontSlotRef = useRef<HTMLDivElement | null>(null);
  const backTicketRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontTicketRefs = useRef<(HTMLDivElement | null)[]>([]);
  const backBillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const frontBillRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sparkRefs = useRef<(HTMLDivElement | null)[]>([]);
  const rafRef = useRef<number>(0);

  const getSlotRectRef = useRef(getSlotRect);
  getSlotRectRef.current = getSlotRect;

  const screenCbRef = useRef(onRequestScreen);
  screenCbRef.current = onRequestScreen;
  const captionCbRef = useRef(onCaptionChange);
  captionCbRef.current = onCaptionChange;

  const syncFrontBounds = useCallback(() => {
    const f = frontSlotRef.current;
    const rect = getSlotRectRef.current?.();
    if (!f) return;
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      f.style.opacity = '0';
      return;
    }
    f.style.left = `${rect.left}px`;
    f.style.top = `${rect.top}px`;
    f.style.width = `${rect.width}px`;
    f.style.height = `${rect.height}px`;
    f.style.opacity = '1';
  }, []);

  // Orchestration temporelle dès que la section active est immobile depuis 3 s
  useEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }

    if (!active) {
      setAct(0);
      setS2Phase('idle');
      setS3Phase('idle');
      setS4Active(false);
      setIsClosing(false);
      captionCbRef.current?.(null);
      return;
    }

    const timers: number[] = [];
    setIsClosing(false);

    if (chapter === 0) {
      // Section 1 : Acte 1 (Tickets 3D) -> Acte 2 (Pouf billets) -> Acte 3 (CachePass) -> retour état initial
      setAct(1);
      screenCbRef.current(null);
      captionCbRef.current?.('Vendez vos tickets');

      timers.push(
        window.setTimeout(() => {
          setAct(2);
          captionCbRef.current?.('Votre argent directement sur MoMo');
        }, 4200)
      );

      timers.push(
        window.setTimeout(() => {
          setAct(3);
          screenCbRef.current(3); // Carte virtuelle CachePass réelle dans l'iPhone 3D
          captionCbRef.current?.('Gagnez encore plus d’argent caché avec des jeux');
        }, 7700)
      );

      timers.push(
        window.setTimeout(() => {
          setIsClosing(true);
          screenCbRef.current(null);
          captionCbRef.current?.(null);
        }, 11500)
      );

      timers.push(
        window.setTimeout(() => {
          setAct(0);
          setIsClosing(false);
        }, 11950)
      );
    } else if (chapter === 1) {
      // Section 2 : Vraie affiche CINÉ CHILL -> Drag & Drop -> événement prêt -> retour état initial Bléhoun
      setS2Phase('grab');
      timers.push(window.setTimeout(() => setS2Phase('drag'), 280));
      timers.push(
        window.setTimeout(() => {
          setS2Phase('done');
          screenCbRef.current(0); // CINÉ CHILL créée sur l'écran 3D
          captionCbRef.current?.('Événement prêt');
        }, 1680)
      );

      timers.push(
        window.setTimeout(() => {
          setIsClosing(true);
          screenCbRef.current(null);
          captionCbRef.current?.(null);
        }, 4900)
      );

      timers.push(
        window.setTimeout(() => {
          setS2Phase('idle');
          setIsClosing(false);
        }, 5350)
      );
    } else if (chapter === 2) {
      // Section 3 : Vrais logos MoMo / Moov / Celtiis -> appui -> écran jaune MTN -> retour état initial MoMo
      setS3Phase('ops');
      timers.push(window.setTimeout(() => setS3Phase('tap'), 650));
      timers.push(
        window.setTimeout(() => {
          setS3Phase('mtn');
          screenCbRef.current(5); // Écran jaune officiel MTN "Vous avez reçu 3 500 FCFA"
          captionCbRef.current?.('Retrait automatique');
        }, 1220)
      );

      timers.push(
        window.setTimeout(() => {
          setIsClosing(true);
          screenCbRef.current(null);
          captionCbRef.current?.(null);
        }, 4450)
      );

      timers.push(
        window.setTimeout(() => {
          setS3Phase('idle');
          setIsClosing(false);
        }, 4900)
      );
    } else if (chapter === 3) {
      // Section 4 : Radar + repères CachePass -> retour état initial calme
      setS4Active(true);
      timers.push(
        window.setTimeout(() => {
          setIsClosing(true);
          screenCbRef.current(null);
          captionCbRef.current?.(null);
        }, 4200)
      );

      timers.push(
        window.setTimeout(() => {
          setS4Active(false);
          setIsClosing(false);
        }, 4650)
      );
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [active, chapter]);

  useLayoutEffect(() => {
    if (!active) return;
    syncFrontBounds();
  }, [active, chapter, act, s2Phase, s3Phase, s4Active, isMobile, frontHost, syncFrontBounds]);

  useEffect(() => {
    if (!active) return;
    window.addEventListener('scroll', syncFrontBounds, { passive: true });
    window.addEventListener('resize', syncFrontBounds, { passive: true });
    return () => {
      window.removeEventListener('scroll', syncFrontBounds);
      window.removeEventListener('resize', syncFrontBounds);
    };
  }, [active, syncFrontBounds]);

  // Boucle physique 60fps pour Acte 1 (rotation 3D rapide avant/arrière) & Acte 2 (pouf + chute des billets FCFA)
  useEffect(() => {
    if (!active || chapter !== 0 || (act !== 1 && act !== 2)) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      return;
    }

    syncFrontBounds();

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (act === 1 && reducedMotion) {
      const staticAngles = [0.25, 1.55, 2.8, 4.1, 5.2];
      const rx = isMobile ? 128 : 206;
      ORBIT_TICKETS.forEach((_, idx) => {
        const backEl = backTicketRefs.current[idx];
        const frontEl = frontTicketRefs.current[idx];
        const angle = staticAngles[idx % staticAngles.length];
        const depth = Math.cos(angle);
        const x = Math.sin(angle) * rx;
        const y = depth * 18 + (idx % 2 === 0 ? -24 : 24);
        const scale = 0.78 + (depth + 1) * 0.16;
        const tf = `perspective(1000px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        if (backEl) {
          backEl.style.transform = tf;
          backEl.style.opacity = depth < 0 ? '0.82' : '0';
        }
        if (frontEl) {
          frontEl.style.transform = tf;
          frontEl.style.opacity = depth >= 0 ? '1' : '0';
        }
      });
      return;
    }

    if (reducedMotion) return;

    const startTime = performance.now();

    if (act === 1) {
      const rxBase = isMobile ? 128 : 206;
      const ryBase = isMobile ? 22 : 30;

      const animateOrbit = (now: number) => {
        syncFrontBounds();
        const t = (now - startTime) / 1000;
        const entry = Math.min(1, t / 0.45);
        const rx = rxBase * entry;

        ORBIT_TICKETS.forEach((_, idx) => {
          const backEl = backTicketRefs.current[idx];
          const frontEl = frontTicketRefs.current[idx];
          if (!backEl && !frontEl) return;

          const phase = (idx / ORBIT_TICKETS.length) * Math.PI * 2;
          const angle = t * 3.15 + phase;
          const x = Math.sin(angle) * rx;
          const depth = Math.cos(angle); // +1 = plein écran devant, -1 = derrière le châssis
          const trackOffset = idx % 2 === 0 ? (isMobile ? -20 : -30) : (isMobile ? 20 : 28);
          const slantedWave = Math.sin(angle) * (isMobile ? -15 : -24);
          const y = depth * ryBase + slantedWave + trackOffset;
          const scale = 0.68 + (depth + 1) * 0.23; // 0.68 arrière -> 1.14 devant l'écran
          const rotY = Math.sin(angle) * 38;
          const rotZ = Math.cos(angle) * (idx % 2 === 0 ? -4 : 4);
          const tf = `perspective(1000px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;

          const inFront = depth >= 0;
          const alpha = Math.min(1, entry * (inFront ? 1 : 0.72 + (depth + 1) * 0.14));

          if (frontEl) {
            frontEl.style.transform = tf;
            frontEl.style.opacity = inFront ? String(alpha) : '0';
          }
          if (backEl) {
            backEl.style.transform = tf;
            backEl.style.opacity = inFront ? '0' : String(alpha);
          }
        });

        rafRef.current = requestAnimationFrame(animateOrbit);
      };

      rafRef.current = requestAnimationFrame(animateOrbit);
      return () => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
      };
    }

    // Acte 2 : Pouf d'anniversaire depuis l'arrière du mockup (slot z-5 -> frontHost z-20 en chute au sol)
    const billState = BILL_SPECS.map((spec) => {
      const baseSpeed = (isMobile ? 155 : 230) * spec.speedScale;
      return {
        x: 0,
        y: 0,
        vx: Math.cos(spec.angle) * baseSpeed,
        vy: Math.sin(spec.angle) * baseSpeed - (isMobile ? 65 : 95),
        gravity: isMobile ? 430 : 520,
        floorY: (isMobile ? 104 : 168) + spec.floorOffset,
        rot: (spec.id % 2 === 0 ? 1 : -1) * 18,
        vr: ((spec.id % 5) - 2) * 120,
        landRot: spec.landRot,
        swayPhase: spec.swayPhase,
        landed: false,
      };
    });

    const sparkState = SPARK_SPECS.map((sp) => ({
      x: 0,
      y: 0,
      vx: Math.cos(sp.angle) * sp.speed * (isMobile ? 0.72 : 1),
      vy: Math.sin(sp.angle) * sp.speed * (isMobile ? 0.72 : 1) - 85,
      rot: sp.id * 25,
      vr: ((sp.id % 3) - 1) * 280,
    }));

    let last = performance.now();
    const animateBills = (now: number) => {
      syncFrontBounds();
      const dt = Math.min(0.035, (now - last) / 1000);
      const total = (now - startTime) / 1000;
      last = now;

      sparkState.forEach((sp, idx) => {
        const el = sparkRefs.current[idx];
        if (!el) return;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 320 * dt;
        sp.rot += sp.vr * dt;
        el.style.opacity = String(Math.max(0, 1 - total / 1.15));
        el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) rotate(${sp.rot.toFixed(0)}deg)`;
      });

      billState.forEach((b, idx) => {
        const backEl = backBillRefs.current[idx];
        const frontEl = frontBillRefs.current[idx];
        if (!backEl && !frontEl) return;
        if (!b.landed) {
          const sway = Math.sin(total * 7 + b.swayPhase) * 26;
          b.x += (b.vx + sway) * dt;
          b.vx *= 1 - 0.85 * dt;
          b.y += b.vy * dt;
          b.vy += b.gravity * dt;
          b.rot += b.vr * dt;
          if (b.y >= b.floorY) {
            b.y = b.floorY;
            b.landed = true;
            b.rot = b.landRot;
          }
        }
        const inFront = total > 0.34 && b.vy > 0;
        const alpha = Math.min(1, total * 9);
        const tf = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg)`;
        if (frontEl) {
          frontEl.style.transform = tf;
          frontEl.style.opacity = inFront ? String(alpha) : '0';
        }
        if (backEl) {
          backEl.style.transform = tf;
          backEl.style.opacity = inFront ? '0' : String(alpha);
        }
      });

      if (total < 3.4) {
        rafRef.current = requestAnimationFrame(animateBills);
      }
    };

    rafRef.current = requestAnimationFrame(animateBills);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [active, chapter, act, isMobile, frontHost, syncFrontBounds]);

  if (!active) return null;

  const renderOrbitTicket = (tk: OrbitTicketItem, isFrontLayer: boolean, idx: number) => (
    <div
      key={`${isFrontLayer ? 'f' : 'b'}-${tk.tag}`}
      ref={(el) => {
        if (isFrontLayer) {
          frontTicketRefs.current[idx] = el;
        } else {
          backTicketRefs.current[idx] = el;
        }
      }}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: isMobile ? '90px' : '122px',
        height: isMobile ? '44px' : '58px',
        marginLeft: isMobile ? '-45px' : '-61px',
        marginTop: isMobile ? '-22px' : '-29px',
        borderRadius: '11px',
        background: isFrontLayer
          ? 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)'
          : 'linear-gradient(135deg, #CBD5E1 0%, #94A3B8 100%)',
        border: isFrontLayer ? '1.5px solid #FFD700' : '1.5px solid rgba(255, 215, 0, 0.55)',
        boxShadow: isFrontLayer
          ? '0 18px 34px rgba(2, 6, 23, 0.58)'
          : '0 8px 16px rgba(2, 6, 23, 0.32)',
        display: 'flex',
        overflow: 'hidden',
        willChange: 'transform, opacity',
        opacity: 0,
        zIndex: isFrontLayer ? 25 : 5,
      }}
    >
      {/* Reflet diagonal */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(120deg, rgba(255,255,255,0.48) 0%, transparent 42%)',
          pointerEvents: 'none',
        }}
      />
      {/* Encoches perforées haut & bas */}
      <span
        style={{
          position: 'absolute',
          right: isMobile ? '17px' : '22px',
          top: '-5px',
          width: '9px',
          height: '9px',
          borderRadius: '999px',
          backgroundColor: '#0B102E',
          border: '1px solid rgba(255, 215, 0, 0.5)',
          zIndex: 2,
        }}
      />
      <span
        style={{
          position: 'absolute',
          right: isMobile ? '17px' : '22px',
          bottom: '-5px',
          width: '9px',
          height: '9px',
          borderRadius: '999px',
          backgroundColor: '#0B102E',
          border: '1px solid rgba(255, 215, 0, 0.5)',
          zIndex: 2,
        }}
      />
      <div
        style={{
          flex: 1,
          padding: isMobile ? '4px 6px' : '6px 8px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          textAlign: 'left',
          borderRight: '1.5px dashed #CBD5E1',
        }}
      >
        <span style={{ fontSize: isMobile ? '6.5px' : '7.5px', fontWeight: 800, color: '#191970' }}>
          {tk.tag}
        </span>
        <span style={{ fontSize: isMobile ? '8px' : '9.5px', fontWeight: 800, color: '#0F172A', lineHeight: 1.1 }}>
          {tk.name}
        </span>
        <span style={{ fontSize: isMobile ? '7.5px' : '9px', fontWeight: 800, color: '#B45309' }}>
          {tk.price}
        </span>
      </div>
      <div
        style={{
          width: isMobile ? '20px' : '26px',
          backgroundColor: '#191970',
          color: '#FFD700',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '2px',
          fontSize: isMobile ? '6px' : '7px',
          fontWeight: 800,
          writingMode: 'vertical-rl',
        }}
      >
        ESSOR
      </div>
    </div>
  );

  const renderBillCard = (bill: BillSpec, isFrontLayer: boolean, idx: number) => (
    <div
      key={`${isFrontLayer ? 'fb' : 'bb'}-${bill.id}`}
      ref={(el) => {
        if (isFrontLayer) {
          frontBillRefs.current[idx] = el;
        } else {
          backBillRefs.current[idx] = el;
        }
      }}
      style={{
        position: 'absolute',
        left: '50%',
        top: '46%',
        width: isMobile ? '72px' : '96px',
        height: isMobile ? '34px' : '46px',
        marginLeft: isMobile ? '-36px' : '-48px',
        marginTop: isMobile ? '-17px' : '-23px',
        borderRadius: '4px',
        overflow: 'hidden',
        boxShadow: isFrontLayer ? '0 10px 22px rgba(0, 0, 0, 0.5)' : '0 6px 14px rgba(0, 0, 0, 0.35)',
        border: '1px solid rgba(255, 255, 255, 0.35)',
        opacity: 0,
        zIndex: isFrontLayer ? 25 : 5,
        willChange: 'transform, opacity',
      }}
    >
      <img
        src={bill.src}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </div>
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{
        overflow: 'visible',
        opacity: isClosing ? 0 : 1,
        transition: 'opacity 420ms ease',
      }}
    >
      <style>{`
        @keyframes essorPopperBoom {
          0% { opacity: 0.92; transform: translate(-50%, -50%) scale(0.25); }
          45% { opacity: 0.85; transform: translate(-50%, -50%) scale(1.45); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(2.05); }
        }
        @keyframes essorSpinSlow {
          to { transform: translate(-50%, -50%) rotate(360deg); }
        }
        @keyframes essorBouncePin {
          0%, 100% { transform: translate3d(0, 0, 0); }
          50% { transform: translate3d(0, -6px, 0); }
        }
        @keyframes essorHintPulse {
          0%, 100% { transform: scale(0.95); opacity: 0.9; }
          50% { transform: scale(1.05); opacity: 1; }
        }
        @keyframes essorRadarExpand {
          0% { opacity: 0.58; transform: translate(-50%, -50%) scale(0.62); }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(1.72); }
        }
        @keyframes essorDragDesk {
          0%   { opacity: 1; transform: translate3d(-168px, 6px, 0) rotate(-4deg) scale(1); }
          22%  { opacity: 1; transform: translate3d(-156px, -18px, 0) rotate(-2deg) scale(1.07); }
          72%  { opacity: 1; transform: translate3d(0px, -16px, 0) rotate(2deg) scale(0.56); }
          100% { opacity: 0; transform: translate3d(0px, -4px, 0) rotate(0deg) scale(0.22); }
        }
        @keyframes essorDragMob {
          0%   { opacity: 1; transform: translate3d(-120px, 4px, 0) rotate(-4deg) scale(1); }
          22%  { opacity: 1; transform: translate3d(-112px, -14px, 0) rotate(-2deg) scale(1.06); }
          72%  { opacity: 1; transform: translate3d(0px, -12px, 0) rotate(2deg) scale(0.52); }
          100% { opacity: 0; transform: translate3d(0px, -2px, 0) rotate(0deg) scale(0.20); }
        }
        @keyframes essorSoftPopIn {
          0% { opacity: 0; transform: translate3d(0, 12px, 0) scale(0.86); }
          100% { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
        }
        @keyframes essorPosterAppear {
          0% { opacity: 0; transform: translate3d(-168px, 18px, 0) rotate(-7deg) scale(0.86); }
          100% { opacity: 1; transform: translate3d(-168px, 6px, 0) rotate(-4deg) scale(1); }
        }
        @keyframes essorPosterAppearMob {
          0% { opacity: 0; transform: translate3d(-120px, 16px, 0) rotate(-7deg) scale(0.86); }
          100% { opacity: 1; transform: translate3d(-120px, 4px, 0) rotate(-4deg) scale(1); }
        }
        @keyframes essorTapClick {
          0% { opacity: 0; transform: translateX(-50%) scale(1.3); }
          40% { opacity: 1; transform: translateX(-50%) scale(0.84); }
          100% { opacity: 0; transform: translateX(-50%) scale(1.45); }
        }
        @media (prefers-reduced-motion: reduce) {
          .essor-anim-reduce-none {
            animation: none !important;
          }
        }
      `}</style>

      {/* SECTION 1 — ACTE 1 : ROTATION 3D ARRIÈRE (slot z-5) */}
      {chapter === 0 && act === 1 && ORBIT_TICKETS.map((tk, idx) => renderOrbitTicket(tk, false, idx))}

      {/* SECTION 1 — ACTE 2 : POUF D'ARGENT ARRIÈRE + BILLETS PHASE INITIALE (slot z-5) */}
      {chapter === 0 && act === 2 && (
        <>
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '48%',
              width: isMobile ? '170px' : '230px',
              height: isMobile ? '170px' : '230px',
              borderRadius: '999px',
              background:
                'radial-gradient(circle, rgba(255, 215, 0, 0.72) 0%, rgba(250, 204, 21, 0.25) 45%, transparent 72%)',
              animation: 'essorPopperBoom 720ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
              zIndex: 5,
            }}
          />
          {SPARK_SPECS.map((sp, idx) => (
            <div
              key={sp.id}
              ref={(el) => {
                sparkRefs.current[idx] = el;
              }}
              style={{
                position: 'absolute',
                left: '50%',
                top: '46%',
                width: '7px',
                height: '7px',
                borderRadius: '2px',
                backgroundColor: sp.color,
                opacity: 0,
                zIndex: 5,
                willChange: 'transform, opacity',
              }}
            />
          ))}
          {BILL_SPECS.map((bill, idx) => renderBillCard(bill, false, idx))}
        </>
      )}

      {/* SECTION 1 — ACTE 3 : CARTE RADAR ISOMÉTRIQUE ARRIÈRE (slot z-5) */}
      {chapter === 0 && act === 3 && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '52%',
            width: isMobile ? '280px' : '380px',
            height: isMobile ? '155px' : '210px',
            marginLeft: isMobile ? '-140px' : '-190px',
            marginTop: isMobile ? '-77px' : '-105px',
            borderRadius: '24px',
            background: 'radial-gradient(circle at 50% 50%, rgba(29, 40, 120, 0.72), rgba(5, 8, 22, 0.88))',
            border: '1px solid rgba(56, 189, 248, 0.38)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
            transform: 'rotateX(54deg) scale(0.92)',
            overflow: 'hidden',
            zIndex: 5,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'linear-gradient(rgba(56, 189, 248, 0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(56, 189, 248, 0.16) 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div
            className="essor-anim-reduce-none"
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: '140px',
              height: '140px',
              borderRadius: '999px',
              border: '2px dashed rgba(255, 215, 0, 0.65)',
              animation: 'essorSpinSlow 8s linear infinite',
            }}
          />
        </div>
      )}

      {/* SECTION 4 — ANNEAUX RADAR EN ARRIÈRE-PLAN DU TÉLÉPHONE (slot z-5) */}
      {chapter === 3 && s4Active &&
        [0, 0.9, 1.8].map((delay, i) => (
          <div
            key={i}
            className="essor-anim-reduce-none"
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: isMobile ? '160px' : '220px',
              height: isMobile ? '160px' : '220px',
              borderRadius: '999px',
              border: '1.5px solid rgba(255, 215, 0, 0.38)',
              animation: `essorRadarExpand 2.7s cubic-bezier(0.16, 1, 0.3, 1) ${delay}s infinite`,
              zIndex: 5,
            }}
          />
        ))}

      {/* ══════════════════════════════════════════════════════════════
          PORTAIL AVANT FIXE (z-20 > Phone3DCanvas z-10)
          Garantit le passage au-dessus de l'iPhone sur Desktop ET Mobile
         ══════════════════════════════════════════════════════════════ */}
      {frontHost &&
        createPortal(
          <div
            ref={frontSlotRef}
            style={{
              position: 'fixed',
              pointerEvents: 'none',
              overflow: 'visible',
              opacity: 0,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                overflow: 'visible',
                opacity: isClosing ? 0 : 1,
                transition: 'opacity 420ms ease',
              }}
            >
            {/* ACTE 1 AVANT : Tickets 3D passant DEVANT l'écran vitré */}
            {chapter === 0 && act === 1 && ORBIT_TICKETS.map((tk, idx) => renderOrbitTicket(tk, true, idx))}

            {/* ACTE 2 AVANT : Billets FCFA retombant devant la base */}
            {chapter === 0 && act === 2 && BILL_SPECS.map((bill, idx) => renderBillCard(bill, true, idx))}

            {/* ACTE 3 AVANT : Repères CachePass & indices */}
            {chapter === 0 && act === 3 && (
              <>
                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    ...(isMobile ? { left: '10px' } : { right: 'calc(50% + 112px)' }),
                    top: isMobile ? '14px' : '44px',
                    padding: isMobile ? '5px 8px' : '6px 10px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1.5px solid #FFD700',
                    color: '#FFD700',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 700,
                    boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
                    animation: 'essorBouncePin 2s ease-in-out infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Ticket caché · Zogbo
                </div>

                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    ...(isMobile ? { right: '10px' } : { left: 'calc(50% + 112px)' }),
                    top: isMobile ? '48px' : '94px',
                    padding: isMobile ? '5px 8px' : '6px 10px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1.5px solid #FFD700',
                    color: '#FFD700',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 700,
                    boxShadow: '0 10px 24px rgba(0,0,0,0.45)',
                    animation: 'essorBouncePin 2s ease-in-out 0.45s infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Ticket caché · Fidjrossè
                </div>

                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    ...(isMobile ? { left: '10px' } : { right: 'calc(50% + 112px)' }),
                    bottom: isMobile ? '14px' : '54px',
                    backgroundColor: '#10B981',
                    color: '#022C22',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 800,
                    padding: isMobile ? '5px 9px' : '6px 11px',
                    borderRadius: '999px',
                    boxShadow: '0 10px 26px rgba(16, 185, 129, 0.4)',
                    animation: 'essorHintPulse 2.4s ease-in-out infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Indice acheté · +300 F
                </div>

                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    ...(isMobile ? { right: '10px' } : { left: 'calc(50% + 112px)' }),
                    bottom: isMobile ? '14px' : '36px',
                    backgroundColor: '#FFD700',
                    color: '#050816',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 800,
                    padding: isMobile ? '5px 9px' : '6px 11px',
                    borderRadius: '999px',
                    boxShadow: '0 10px 26px rgba(255, 215, 0, 0.35)',
                    animation: 'essorHintPulse 2.4s ease-in-out 0.7s infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Carte virtuelle en direct
                </div>
              </>
            )}

            {/* SECTION 2 AVANT — DRAG & DROP DE LA VÉRITABLE AFFICHE CINÉ CHILL */}
            {chapter === 1 && s2Phase !== 'idle' && (
              <>
                {s2Phase === 'drag' && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: isMobile ? '110px' : '170px',
                      height: isMobile ? '210px' : '340px',
                      transform: 'translate(-50%, -50%)',
                      borderRadius: '26px',
                      border: '2px dashed #FFD700',
                      backgroundColor: 'rgba(25, 25, 112, 0.14)',
                      boxShadow: '0 0 28px rgba(255, 215, 0, 0.35)',
                      zIndex: 24,
                    }}
                  />
                )}

                {s2Phase === 'done' && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: isMobile ? '140px' : '210px',
                      height: isMobile ? '140px' : '210px',
                      borderRadius: '999px',
                      background:
                        'radial-gradient(circle, rgba(255, 215, 0, 0.65) 0%, rgba(25, 25, 112, 0.25) 55%, transparent 78%)',
                      animation: 'essorPopperBoom 650ms ease-out forwards',
                      zIndex: 24,
                    }}
                  />
                )}

                {(s2Phase === 'grab' || s2Phase === 'drag') && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                      width: isMobile ? '100px' : '144px',
                      marginLeft: isMobile ? '-50px' : '-72px',
                      marginTop: isMobile ? '-50px' : '-72px',
                      borderRadius: '14px',
                      border: '2.5px solid #FFFFFF',
                      boxShadow: '0 22px 46px rgba(15, 23, 42, 0.28)',
                      transform: isMobile
                        ? 'translate3d(-120px, 4px, 0) rotate(-4deg)'
                        : 'translate3d(-168px, 6px, 0) rotate(-4deg)',
                      animation:
                        s2Phase === 'drag'
                          ? `${isMobile ? 'essorDragMob' : 'essorDragDesk'} 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards`
                          : `${isMobile ? 'essorPosterAppearMob' : 'essorPosterAppear'} 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards`,
                      zIndex: 26,
                      willChange: 'transform, opacity',
                    }}
                  >
                    <img
                      src="/essor-screens/cine-chill-poster.webp"
                      alt=""
                      style={{ width: '100%', display: 'block', borderRadius: '11px' }}
                    />
                    <svg
                      viewBox="0 0 28 28"
                      fill="none"
                      style={{
                        position: 'absolute',
                        right: '10px',
                        bottom: '10px',
                        width: isMobile ? '22px' : '26px',
                        height: isMobile ? '22px' : '26px',
                        filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35))',
                      }}
                    >
                      <path
                        d="M6 3L21 15.5L13.5 16.5L17 24L13.8 25.3L10.3 17.8L5 22V3Z"
                        fill="#FFFFFF"
                        stroke="#0F172A"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </>
            )}

            {/* SECTION 3 AVANT — VRAIS LOGOS MTN MOMO / MOOV MONEY / CELTIIS + APPUI */}
            {chapter === 2 && s3Phase !== 'idle' && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    right: isMobile ? 'calc(50% + 60px)' : 'calc(50% + 114px)',
                    top: isMobile ? '14px' : '44px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '14px',
                    padding: isMobile ? '5px 7px' : '7px 11px',
                    boxShadow:
                      s3Phase === 'tap'
                        ? '0 16px 34px rgba(234, 179, 8, 0.48)'
                        : '0 12px 28px rgba(15, 23, 42, 0.14)',
                    border: s3Phase === 'tap' ? '1.5px solid #FFCC00' : '1px solid rgba(15, 23, 42, 0.08)',
                    transform: s3Phase === 'tap' ? 'scale(1.07)' : 'scale(1)',
                    transition:
                      'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms ease, border-color 320ms ease',
                    animation: 'essorSoftPopIn 420ms cubic-bezier(0.22, 1, 0.36, 1) both',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  <span
                    style={{
                      width: isMobile ? '28px' : '40px',
                      height: isMobile ? '18px' : '24px',
                      borderRadius: '6px',
                      backgroundColor: '#FFCC00',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '2px 4px',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src="/essor-operators/mtn.png"
                      alt="MTN Mobile Money"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </span>
                  <span style={{ fontSize: isMobile ? '9.5px' : '11.5px', fontWeight: 700, color: '#0F172A' }}>
                    Mobile Money
                  </span>
                </div>

                <div
                  style={{
                    position: 'absolute',
                    left: isMobile ? 'calc(50% + 60px)' : 'calc(50% + 108px)',
                    top: isMobile ? '68px' : '118px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '14px',
                    padding: isMobile ? '5px 7px' : '7px 11px',
                    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                    animation: 'essorSoftPopIn 420ms cubic-bezier(0.22, 1, 0.36, 1) 140ms both',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  <span
                    style={{
                      width: isMobile ? '20px' : '26px',
                      height: isMobile ? '20px' : '26px',
                      borderRadius: '6px',
                      backgroundColor: '#FFFFFF',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src="/essor-operators/moov.png"
                      alt="Moov Money"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </span>
                  <span style={{ fontSize: isMobile ? '9.5px' : '11.5px', fontWeight: 700, color: '#0F172A' }}>
                    Moov Money
                  </span>
                </div>

                <div
                  style={{
                    position: 'absolute',
                    right: isMobile ? 'calc(50% + 60px)' : 'calc(50% + 114px)',
                    bottom: isMobile ? '14px' : '58px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backgroundColor: '#FFFFFF',
                    borderRadius: '14px',
                    padding: isMobile ? '5px 7px' : '7px 11px',
                    boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                    border: '1px solid rgba(15, 23, 42, 0.08)',
                    animation: 'essorSoftPopIn 420ms cubic-bezier(0.22, 1, 0.36, 1) 280ms both',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  <span
                    style={{
                      width: isMobile ? '20px' : '26px',
                      height: isMobile ? '20px' : '26px',
                      borderRadius: '6px',
                      backgroundColor: '#16345C',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '2px',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src="/essor-operators/celtiis.png"
                      alt="Celtiis Cash"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                    />
                  </span>
                  <span style={{ fontSize: isMobile ? '9.5px' : '11.5px', fontWeight: 700, color: '#0F172A' }}>
                    Celtiis Cash
                  </span>
                </div>

                {s3Phase === 'tap' && (
                  <div
                    style={{
                      position: 'absolute',
                      left: '50%',
                      bottom: isMobile ? '16px' : '42px',
                      width: '26px',
                      height: '26px',
                      borderRadius: '999px',
                      backgroundColor: 'rgba(255, 204, 0, 0.92)',
                      border: '2px solid #050816',
                      boxShadow: '0 0 0 8px rgba(255, 204, 0, 0.3)',
                      animation: 'essorTapClick 540ms ease-out forwards',
                      zIndex: 26,
                    }}
                  />
                )}
              </>
            )}

            {/* SECTION 4 AVANT — REPÈRES CACHEPASS AU-DESSUS DU MOCKUP */}
            {chapter === 3 && s4Active && (
              <>
                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    right: isMobile ? 'calc(50% + 58px)' : 'calc(50% + 112px)',
                    top: isMobile ? '16px' : '54px',
                    padding: isMobile ? '5px 9px' : '6px 11px',
                    borderRadius: '10px',
                    backgroundColor: 'rgba(15, 23, 42, 0.92)',
                    border: '1.5px solid #FFD700',
                    color: '#FFD700',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 700,
                    boxShadow: '0 10px 24px rgba(0,0,0,0.4)',
                    animation: 'essorBouncePin 2.1s ease-in-out infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Ticket caché · Zogbo
                </div>

                <div
                  className="essor-anim-reduce-none"
                  style={{
                    position: 'absolute',
                    left: isMobile ? 'calc(50% + 58px)' : 'calc(50% + 112px)',
                    bottom: isMobile ? '16px' : '58px',
                    padding: isMobile ? '5px 9px' : '6px 11px',
                    borderRadius: '999px',
                    backgroundColor: '#FFD700',
                    color: '#050816',
                    fontSize: isMobile ? '9.5px' : '11px',
                    fontWeight: 800,
                    boxShadow: '0 10px 24px rgba(255, 215, 0, 0.35)',
                    animation: 'essorHintPulse 2.4s ease-in-out infinite',
                    whiteSpace: 'nowrap',
                    zIndex: 25,
                  }}
                >
                  Indice acheté · +300 F
                </div>
              </>
            )}
            </div>
          </div>,
          frontHost
        )}
    </div>
  );
}
