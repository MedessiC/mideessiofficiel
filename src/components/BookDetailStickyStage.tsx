import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Download, Play } from 'lucide-react';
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
  onRead: (startPage?: number) => void;
  onBuyOrDownload: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(0.0001, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Mise en scène sticky progressive (fond Verre glacé -> Crème dorée) :
 * - Hero : livre centré -> tour complet 360° -> part à gauche sur la même ligne horizontale que le texte + Lire & Acheter
 * - Défilement sticky : le fond change, le livre descend progressivement vers la droite et s'ouvre sur le Sommaire
 */
export default function BookDetailStickyStage({
  book,
  chapters,
  isDownloading,
  downloadProgress,
  downloadSuccess,
  onRead,
  onBuyOrDownload,
}: BookDetailStickyStageProps) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const carrierRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const frontLeafRef = useRef<HTMLDivElement | null>(null);
  const leafFan1Ref = useRef<HTMLDivElement | null>(null);
  const leafFan2Ref = useRef<HTMLDivElement | null>(null);
  const midLeafRef = useRef<HTMLDivElement | null>(null);
  const heroCopyRef = useRef<HTMLDivElement | null>(null);
  const sommaireCopyRef = useRef<HTMLDivElement | null>(null);
  const mobileHeroHeadRef = useRef<HTMLDivElement | null>(null);
  const mobileSommaireHeadRef = useRef<HTMLDivElement | null>(null);
  const sommaireBgRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLButtonElement | null>(null);
  const floorGlowRef = useRef<HTMLDivElement | null>(null);

  const narrative = useMemo(() => buildBookNarrative(book, chapters), [book, chapters]);
  const categoryLabel = normalizeBookCategory(book.category);
  const isMobileRef = useRef(isMobile);
  isMobileRef.current = isMobile;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Boucle 60fps unifiée : entrée 360° centrée -> mise à gauche + suivi progressif du scroll
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const startTime = performance.now();
    let smoothedScroll = 0;
    let prevScrollForDecay = 0;
    let rafId = 0;

    // État d'orbite 3D à la souris / tactile (inertie fluide + retour doux au défilement)
    const orbitTarget = { x: 0, y: 0 };
    const orbitCurrent = { x: 0, y: 0 };
    const orbitVelocity = { x: 0, y: 0 };
    const hoverTarget = { x: 0, y: 0 };
    const hoverCurrent = { x: 0, y: 0 };
    let dragMode: 'none' | 'mouse' | 'touch-pending' | 'touch' = 'none';
    let lastPointerX = 0;
    let lastPointerY = 0;
    let touchStartX = 0;
    let touchStartY = 0;

    const shellEl = shellRef.current;

    const onPointerDown = (e: PointerEvent) => {
      if (!shellEl) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      orbitVelocity.x = 0;
      orbitVelocity.y = 0;
      hoverTarget.x = 0;
      hoverTarget.y = 0;

      if (e.pointerType === 'touch') {
        dragMode = 'touch-pending';
        touchStartX = e.clientX;
        touchStartY = e.clientY;
        return;
      }

      e.preventDefault();
      dragMode = 'mouse';
      shellEl.style.cursor = 'grabbing';
      try {
        shellEl.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture failure on virtual pointers
      }
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (dragMode === 'none') return;

      if (dragMode === 'touch-pending') {
        const totalDx = Math.abs(e.clientX - touchStartX);
        const totalDy = Math.abs(e.clientY - touchStartY);
        if (totalDy > 8 && totalDy >= totalDx) {
          dragMode = 'none';
          return;
        }
        if (totalDx > 6 && totalDx > totalDy * 1.1) {
          dragMode = 'touch';
          lastPointerX = e.clientX;
          lastPointerY = e.clientY;
        } else {
          return;
        }
      }

      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      const deltaRotY = dx * 0.65;
      const deltaRotX = -dy * 0.45;
      orbitTarget.y += deltaRotY;
      orbitTarget.x = Math.max(-42, Math.min(42, orbitTarget.x + deltaRotX));
      orbitVelocity.y = deltaRotY * 0.42;
      orbitVelocity.x = deltaRotX * 0.32;
    };

    const onPointerRelease = (e: PointerEvent) => {
      if (dragMode === 'none') return;
      dragMode = 'none';
      if (shellEl) {
        shellEl.style.cursor = 'grab';
        try {
          if (shellEl.hasPointerCapture?.(e.pointerId)) {
            shellEl.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
      }
    };

    const onShellHoverMove = (e: PointerEvent) => {
      if (dragMode !== 'none' || e.pointerType !== 'mouse' || !shellEl || reduceMotion) return;
      const rect = shellEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      hoverTarget.y = nx * 10;
      hoverTarget.x = -ny * 6;
    };

    const onShellHoverLeave = () => {
      hoverTarget.x = 0;
      hoverTarget.y = 0;
    };

    const onShellDoubleClick = () => {
      orbitTarget.x = 0;
      orbitTarget.y = 0;
      orbitVelocity.x = 0;
      orbitVelocity.y = 0;
    };

    if (shellEl) {
      shellEl.addEventListener('pointerdown', onPointerDown);
      shellEl.addEventListener('pointermove', onShellHoverMove);
      shellEl.addEventListener('pointerleave', onShellHoverLeave);
      shellEl.addEventListener('dblclick', onShellDoubleClick);
    }
    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onPointerRelease);
    window.addEventListener('pointercancel', onPointerRelease);

    const getScrollProgress = () => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      const stickyTop = 64;
      const scrollable = Math.max(1, track.offsetHeight - Math.max(320, window.innerHeight - stickyTop));
      const traveled = stickyTop - rect.top;
      return clamp01(traveled / scrollable);
    };

    const renderFrame = (now: number) => {
      const targetScroll = getScrollProgress();
      smoothedScroll = reduceMotion
        ? targetScroll
        : smoothedScroll + (targetScroll - smoothedScroll) * 0.14;

      const elapsed = now - startTime;
      const mobile = isMobileRef.current;
      const scrollOverridesIntro = smoothedScroll > 0.03;
      const stageH = stageRef.current?.clientHeight || 740;
      const mobScaleBase = clamp01((stageH - 540) / 240);
      const mobHeroScale = lerp(0.46, 0.60, mobScaleBase);
      const mobOpenScale = lerp(0.40, 0.52, mobScaleBase);
      const mobHeroTopPct = lerp(50, 47, mobScaleBase);
      const mobOpenTopPct = lerp(47, 45, mobScaleBase);

      let leftPct: number;
      let topPct: number;
      let scaleVal: number;
      let rotX: number;
      let rotY: number;
      let rotZ = 0;
      let coverDeg = 0;
      let leafFan1Deg = 0;
      let leafFan2Deg = 0;
      let midLeafDeg = 0;
      let heroOpacity = 0;
      let heroShiftY = 0;
      let mobileHeroTitleOpacity = 1;
      let sommaireOpacity = 0;
      let sommaireShiftY = 0;
      let bgCrossfade = 0;
      let hintOpacity = 0;

      if (!scrollOverridesIntro && !reduceMotion && elapsed < 1780) {
        // 0 -> 260ms : centre, 260 -> 1140ms : tour complet 360°, 1140 -> 1780ms : se pose à gauche incliné vers la droite
        const spinT = smoothstep(260, 1140, elapsed);
        const glideT = smoothstep(1140, 1780, elapsed);

        leftPct = mobile ? 50 : lerp(50, 26, glideT);
        topPct = mobile ? mobHeroTopPct : 49;
        scaleVal = mobile ? lerp(mobHeroScale + 0.02, mobHeroScale, glideT) : lerp(1.06, 1.0, glideT);

        rotY = spinT < 1 ? lerp(-14, 350, spinT) : lerp(350, 383, glideT);
        rotX = lerp(4, 6, glideT);
        rotZ = lerp(0, 3.2, glideT);
        coverDeg = lerp(0, -4.5, glideT);
        leafFan1Deg = lerp(0, -2.5, glideT);
        leafFan2Deg = lerp(0, -1.2, glideT);

        heroOpacity = smoothstep(0.15, 0.95, glideT);
        heroShiftY = (1 - heroOpacity) * 16;
        mobileHeroTitleOpacity = 1;
        hintOpacity = smoothstep(0.5, 1, glideT);
      } else {
        // Descente progressive (Hero -> Sommaire) en ouvrant les feuillets fournis
        const p = smoothedScroll;
        const cross = smoothstep(0.06, 0.72, p);
        const descendCurve = smoothstep(0.0, 0.88, p);
        const openCurve = smoothstep(0.22, 0.84, p);
        const fan1Curve = smoothstep(0.28, 0.86, p);
        const fan2Curve = smoothstep(0.32, 0.88, p);
        const pageCurve = smoothstep(0.36, 0.92, p);

        leftPct = mobile ? lerp(50, 64, cross) : lerp(26, 79, cross);
        topPct = mobile ? lerp(mobHeroTopPct, mobOpenTopPct, descendCurve) : lerp(49, 55, descendCurve);
        scaleVal = mobile ? lerp(mobHeroScale, mobOpenScale, cross) : lerp(1.0, 0.96, cross);

        rotY = lerp(383, 352, cross);
        rotX = lerp(6, 10, cross);
        rotZ = lerp(3.2, 0, cross);

        coverDeg = lerp(-4.5, -144, openCurve);
        leafFan1Deg = lerp(-2.5, -139.5, fan1Curve);
        leafFan2Deg = lerp(-1.2, -136.5, fan2Curve);
        midLeafDeg = lerp(0, -133, pageCurve);

        heroOpacity = 1 - smoothstep(0.04, 0.34, p);
        heroShiftY = -smoothstep(0.04, 0.34, p) * 18;
        mobileHeroTitleOpacity = heroOpacity;

        sommaireOpacity = smoothstep(0.42, 0.78, p);
        sommaireShiftY = (1 - sommaireOpacity) * 18;

        bgCrossfade = smoothstep(0.22, 0.72, p);
        hintOpacity = 1 - smoothstep(0.04, 0.2, p);
      }

      if (dragMode !== 'mouse' && dragMode !== 'touch') {
        if (Math.abs(smoothedScroll - prevScrollForDecay) > 0.002) {
          orbitTarget.x *= 0.88;
          orbitTarget.y *= 0.88;
        }
        orbitTarget.y += orbitVelocity.y;
        orbitTarget.x = Math.max(-42, Math.min(42, orbitTarget.x + orbitVelocity.x));
        orbitVelocity.y *= 0.9;
        orbitVelocity.x *= 0.9;
      }
      prevScrollForDecay = smoothedScroll;

      orbitCurrent.x += (orbitTarget.x - orbitCurrent.x) * 0.18;
      orbitCurrent.y += (orbitTarget.y - orbitCurrent.y) * 0.18;
      hoverCurrent.x += (hoverTarget.x - hoverCurrent.x) * 0.14;
      hoverCurrent.y += (hoverTarget.y - hoverCurrent.y) * 0.14;

      const composedRotX = Math.max(-55, Math.min(55, rotX + orbitCurrent.x + hoverCurrent.x));
      const composedRotY = rotY + orbitCurrent.y + hoverCurrent.y;

      if (carrierRef.current) {
        carrierRef.current.style.left = `${leftPct.toFixed(2)}%`;
        carrierRef.current.style.top = `${topPct.toFixed(2)}%`;
        carrierRef.current.style.transform = `translate3d(-50%, -50%, 0) scale(${scaleVal.toFixed(3)})`;
      }

      if (shellRef.current) {
        shellRef.current.style.transform = `rotateX(${composedRotX.toFixed(2)}deg) rotateY(${composedRotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)`;
      }

      if (frontLeafRef.current) {
        frontLeafRef.current.style.transform = `rotateY(${coverDeg.toFixed(2)}deg)`;
      }

      if (leafFan1Ref.current) {
        leafFan1Ref.current.style.transform = `rotateY(${leafFan1Deg.toFixed(2)}deg)`;
      }

      if (leafFan2Ref.current) {
        leafFan2Ref.current.style.transform = `rotateY(${leafFan2Deg.toFixed(2)}deg)`;
      }

      if (midLeafRef.current) {
        midLeafRef.current.style.transform = `rotateY(${midLeafDeg.toFixed(2)}deg)`;
      }

      if (mobileHeroHeadRef.current) {
        mobileHeroHeadRef.current.style.opacity = mobileHeroTitleOpacity.toFixed(3);
      }

      if (mobileSommaireHeadRef.current) {
        mobileSommaireHeadRef.current.style.opacity = sommaireOpacity.toFixed(3);
      }

      if (heroCopyRef.current) {
        heroCopyRef.current.style.opacity = heroOpacity.toFixed(3);
        heroCopyRef.current.style.transform = mobile
          ? `translate3d(0, ${heroShiftY.toFixed(2)}px, 0)`
          : `translate3d(0, calc(-50% + ${heroShiftY.toFixed(2)}px), 0)`;
        heroCopyRef.current.style.pointerEvents = heroOpacity > 0.25 ? 'auto' : 'none';
      }

      if (sommaireCopyRef.current) {
        sommaireCopyRef.current.style.opacity = sommaireOpacity.toFixed(3);
        sommaireCopyRef.current.style.transform = mobile
          ? `translate3d(0, ${sommaireShiftY.toFixed(2)}px, 0)`
          : `translate3d(0, calc(-50% + ${sommaireShiftY.toFixed(2)}px), 0)`;
        sommaireCopyRef.current.style.pointerEvents = sommaireOpacity > 0.25 ? 'auto' : 'none';
      }

      if (sommaireBgRef.current) {
        sommaireBgRef.current.style.opacity = bgCrossfade.toFixed(3);
      }

      if (scrollHintRef.current) {
        scrollHintRef.current.style.opacity = hintOpacity.toFixed(3);
      }

      if (floorGlowRef.current) {
        const glowScale = lerp(0.95, 1.32, smoothstep(0.24, 0.82, smoothedScroll));
        floorGlowRef.current.style.transform = `translateX(-50%) scaleX(${glowScale.toFixed(2)})`;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      if (shellEl) {
        shellEl.removeEventListener('pointerdown', onPointerDown);
        shellEl.removeEventListener('pointermove', onShellHoverMove);
        shellEl.removeEventListener('pointerleave', onShellHoverLeave);
        shellEl.removeEventListener('dblclick', onShellDoubleClick);
      }
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onPointerRelease);
      window.removeEventListener('pointercancel', onPointerRelease);
    };
  }, [book.id]);

  const scrollToSommaire = () => {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = track.getBoundingClientRect().top + window.scrollY;
    const targetY = trackTop - 64 + Math.max(420, (track.offsetHeight - (window.innerHeight - 64)) * 0.9);
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const bookW = 246;
  const bookH = 369;
  const bookDepth = 28;
  const halfDepth = bookDepth / 2;
  const overhang = 4.5;
  const spineTitle = book.title.length > 26 ? `${book.title.slice(0, 24)}…` : book.title;
  const openPageChapters = chapters.slice(0, 9);
  const numericPrice = Number(book.price);
  const effectivePrice =
    !Number.isNaN(numericPrice) && numericPrice > 0
      ? numericPrice
      : DEFAULT_BOOK_PRICE;
  const priceLabel = `${effectivePrice.toLocaleString('fr-FR')} F`;

  return (
    <section
      ref={trackRef}
      aria-label={`Présentation interactive de ${book.title}`}
      className="bds-track"
    >
      <style>{`
        .bds-track {
          position: relative;
          height: 220vh;
          min-height: 1480px;
          font-family: Poppins, sans-serif;
        }

        @media (max-width: 767px) {
          .bds-track {
            height: 205vh;
            min-height: 1260px;
          }
        }

        .bds-stage {
          position: sticky;
          top: 64px;
          height: calc(100vh - 64px);
          height: calc(100dvh - 64px);
          min-height: 520px;
          width: 100%;
          overflow: hidden;
        }

        /* Fond 1 : Verre glacé & cobalt doux */
        .bds-bg-verre {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(62% 72% at 26% 50%, rgba(99, 102, 241, 0.14) 0%, transparent 72%),
            radial-gradient(54% 60% at 84% 24%, rgba(14, 165, 233, 0.14) 0%, transparent 70%),
            linear-gradient(140deg, #EDF3FF 0%, #F7FAFF 52%, #EAEFFA 100%);
        }

        /* Fond 2 : Crème dorée au défilement vers le Sommaire */
        .bds-bg-creme {
          position: absolute;
          inset: 0;
          opacity: 0;
          pointer-events: none;
          background:
            radial-gradient(62% 68% at 72% 48%, rgba(212, 161, 30, 0.14) 0%, transparent 72%),
            linear-gradient(160deg, #FCF8EE 0%, #FAF3E0 58%, #F4E9CC 100%);
        }

        .bds-frosted-sheen {
          position: absolute;
          inset: -25%;
          pointer-events: none;
          transform: rotate(-14deg);
          background: linear-gradient(90deg, transparent 22%, rgba(255, 255, 255, 0.55) 48%, rgba(255, 255, 255, 0.12) 66%, transparent 88%);
        }

        .bds-inner {
          position: relative;
          z-index: 10;
          height: 100%;
          max-width: 1152px;
          margin: 0 auto;
          padding: 0 24px;
        }

        @media (min-width: 768px) {
          .bds-inner {
            padding: 0 36px;
          }
        }

        .bds-top-bar {
          position: relative;
          z-index: 30;
          padding-top: 18px;
        }

        @media (min-width: 768px) {
          .bds-top-bar {
            padding-top: 24px;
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
        }
        .bds-back-link:hover {
          color: #191970;
        }

        .bds-book-carrier {
          position: absolute;
          left: 50%;
          top: 48%;
          z-index: 25;
          perspective: 1500px;
          pointer-events: none;
          will-change: transform, left, top;
        }

        .bds-book-shell {
          position: relative;
          transform-style: preserve-3d;
          will-change: transform;
          pointer-events: auto;
          cursor: grab;
          user-select: none;
          -webkit-user-select: none;
          touch-action: pan-y;
        }
        .bds-book-shell:active {
          cursor: grabbing;
        }

        .bds-face {
          position: absolute;
          inset: 0;
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }

        .bds-hinge {
          position: absolute;
          inset: 0;
          transform-style: preserve-3d;
        }

        .bds-cover-leaf {
          position: absolute;
          inset: 0;
          transform-origin: left center;
          transform-style: preserve-3d;
          will-change: transform;
        }

        .bds-mid-leaf {
          position: absolute;
          inset: 0;
          transform-origin: left center;
          transform-style: preserve-3d;
          will-change: transform;
        }

        .bds-floor-glow {
          position: absolute;
          left: 50%;
          bottom: -28px;
          width: 224px;
          height: 24px;
          transform: translateX(-50%);
          border-radius: 999px;
          background: radial-gradient(ellipse at center, rgba(15, 23, 42, 0.24) 0%, rgba(15, 23, 42, 0) 76%);
          filter: blur(8px);
          pointer-events: none;
        }

        /* Colonnes alignées exactement sur le même axe horizontal que le livre */
        .bds-copy-right {
          position: absolute;
          top: 49%;
          right: 36px;
          width: 51%;
          max-width: 550px;
          transform: translate3d(0, -50%, 0);
          z-index: 30;
        }

        .bds-copy-left {
          position: absolute;
          top: 55%;
          left: 36px;
          width: 42%;
          max-width: 445px;
          transform: translate3d(0, -50%, 0);
          z-index: 30;
        }

        .bds-mobile-header {
          display: none;
        }

        .bds-stack-md {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .bds-kicker {
          font-size: 12px;
          font-weight: 600;
          color: rgba(25, 25, 112, 0.68);
          margin: 0 0 6px;
        }

        .bds-hero-title {
          font-size: clamp(32px, 5.2vw, 52px);
          font-weight: 700;
          line-height: 1.06;
          letter-spacing: -0.03em;
          color: #191970;
          margin: 0;
        }

        .bds-body-copy {
          display: flex;
          flex-direction: column;
          gap: 10px;
          font-size: 13px;
          line-height: 1.6;
          color: #334155;
        }
        @media (min-width: 768px) {
          .bds-body-copy {
            font-size: 14px;
          }
        }

        .bds-cta-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          padding-top: 4px;
        }

        .bds-btn-read {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 24px;
          border-radius: 9999px;
          background-color: #191970;
          color: #FFD700;
          font-size: 14px;
          font-weight: 800;
          box-shadow: 0 10px 24px -10px rgba(25, 25, 112, 0.45);
          transition: background-color 180ms ease, transform 160ms ease;
        }
        .bds-btn-read:hover {
          background-color: #141560;
        }
        .bds-btn-read:active {
          transform: scale(0.98);
        }

        .bds-btn-buy {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 22px;
          border-radius: 9999px;
          background-color: rgba(255, 255, 255, 0.72);
          border: 1.5px solid rgba(25, 25, 112, 0.28);
          color: #191970;
          font-size: 14px;
          font-weight: 700;
          backdrop-filter: blur(8px);
          transition: background-color 180ms ease, border-color 180ms ease;
        }
        .bds-btn-buy:hover {
          background-color: #FFFFFF;
          border-color: #191970;
        }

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
          font-size: 13px;
          line-height: 1.6;
          color: #475569;
          margin: 0;
        }
        @media (min-width: 768px) {
          .bds-sum-desc {
            font-size: 13.5px;
          }
        }

        /* Liste typographique sobre des chapitres : zéro cadre ni bouton encadré */
        .bds-chapters-list {
          display: grid;
          grid-template-columns: minmax(0, 1fr);
          gap: 7px 20px;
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
          background: transparent;
          border: none;
          font-size: 12.5px;
          color: #191970;
          cursor: pointer;
          transition: opacity 150ms ease;
        }
        .bds-chapter-link:hover {
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .bds-scroll-hint {
          position: absolute;
          bottom: 18px;
          left: 50%;
          transform: translateX(-50%);
          z-index: 30;
          font-size: 12px;
          font-weight: 600;
          color: rgba(25, 25, 112, 0.68);
          display: none;
          transition: color 180ms ease;
        }
        .bds-scroll-hint:hover {
          color: #191970;
        }
        @media (min-width: 640px) {
          .bds-scroll-hint {
            display: inline-flex;
          }
        }

        /* Règles mobiles placées en dernier pour garantir priorité CSS et dégagement de la barre basse mobile */
        @media (max-width: 767px) {
          .bds-top-bar {
            padding-top: 10px;
          }
          .bds-mobile-header {
            display: grid;
            position: relative;
            z-index: 25;
            margin-top: 6px;
            text-align: center;
          }
          .bds-copy-right,
          .bds-copy-left {
            top: auto;
            left: 20px;
            right: 20px;
            bottom: calc(env(safe-area-inset-bottom, 0px) + 28px);
            width: auto;
            max-width: none;
            transform: none;
            text-align: center;
          }
          .bds-desktop-head {
            display: none;
          }
          .bds-stack-md {
            gap: 8px;
            align-items: center;
          }
          .bds-kicker,
          .bds-sum-kicker {
            margin: 0 0 3px;
            font-size: 11px;
            text-align: center;
          }
          .bds-hero-title,
          .bds-sum-title {
            text-align: center;
          }
          .bds-body-copy {
            font-size: 12px;
            line-height: 1.44;
            gap: 6px;
            width: 100%;
            max-width: none;
            margin: 0;
            text-align: justify;
            text-align-last: left;
            hyphens: auto;
          }
          .bds-cta-row {
            justify-content: center;
          }
          .bds-sum-desc {
            font-size: 12px;
            line-height: 1.44;
            width: 100%;
            max-width: none;
            margin: 0;
            text-align: justify;
            text-align-last: left;
            hyphens: auto;
          }
          .bds-chapters-list {
            gap: 5px 14px;
            max-width: 265px;
            margin: 0 auto;
            text-align: left;
          }
          .bds-chapter-link {
            font-size: 11.5px;
          }
          .bds-btn-read,
          .bds-btn-buy {
            padding: 9px 18px;
            font-size: 13px;
          }
        }
        @media (max-width: 767px) and (max-height: 680px) {
          .bds-copy-right,
          .bds-copy-left {
            bottom: calc(env(safe-area-inset-bottom, 0px) + 18px);
          }
        }
      `}</style>

      <div ref={stageRef} className="bds-stage">
        <div className="bds-bg-verre" aria-hidden="true" />
        <div ref={sommaireBgRef} className="bds-bg-creme" aria-hidden="true" />
        <div className="bds-frosted-sheen" aria-hidden="true" />

        <div className="bds-inner">
          {/* Retour sobre sans badge */}
          <div className="bds-top-bar">
            <Link to="/librairies" className="bds-back-link">
              <ArrowLeft className="w-4 h-4" />
              <span>Bibliothèque</span>
            </Link>
          </div>

          {/* Mobile uniquement : Titre en haut (au-dessus du livre 3D animé) */}
          <div className="bds-mobile-header">
            <div ref={mobileHeroHeadRef} style={{ gridArea: '1 / 1' }}>
              <p className="bds-kicker">
                {[
                  categoryLabel,
                  book.pages ? `${book.pages} pages` : null,
                  book.level || null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <div className="bds-hero-title" role="presentation">{book.title}</div>
            </div>

            <div ref={mobileSommaireHeadRef} style={{ gridArea: '1 / 1', opacity: 0, pointerEvents: 'none' }}>
              <p className="bds-sum-kicker">
                {chapters.length > 0 ? `Sommaire · ${chapters.length} chapitres` : 'Vue d’ensemble'}
              </p>
              <div className="bds-sum-title" role="presentation">
                Ce que tu vas découvrir page après page
              </div>
            </div>
          </div>

          {/* Mockup 3D mobile/desktop qui descend progressivement et s'ouvre sur le Sommaire */}
          <div ref={carrierRef} className="bds-book-carrier" aria-hidden="true">
            <div
              ref={shellRef}
              className="bds-book-shell"
              style={{ width: bookW, height: bookH }}
            >
              {/* 4e de couverture réelle */}
              <div
                className="bds-face overflow-hidden"
                style={{
                  backgroundColor: '#191970',
                  borderRadius: '6px 0 0 6px',
                  transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
                  boxShadow: '0 4px 14px rgba(15, 23, 42, 0.2)',
                }}
              >
                {book.back_cover_image ? (
                  <img
                    src={book.back_cover_image}
                    alt=""
                    loading="eager"
                    decoding="sync"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                    className="block w-full h-full object-cover select-none"
                  />
                ) : (
                  <div className="w-full h-full p-5 flex flex-col justify-between" style={{ color: '#FAFAFA', backgroundColor: '#191970' }}>
                    <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: '#FFD700' }}>
                      MIDEESSI Learn
                    </span>
                    <p className="text-sm font-bold leading-snug">{book.title}</p>
                    <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.75)' }}>mideessi.com</span>
                  </div>
                )}
              </div>

              {/* Reliure gauche */}
              <div
                className="bds-face flex items-center justify-center"
                style={{
                  backgroundColor: '#191970',
                  width: bookDepth,
                  left: -halfDepth,
                  right: 'auto',
                  transform: 'rotateY(-90deg)',
                  boxShadow: 'inset 0 0 8px rgba(0, 0, 0, 0.4)',
                }}
              >
                <span
                  className="font-bold whitespace-nowrap"
                  style={{
                    color: '#FFD700',
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                    fontSize: '12px',
                    letterSpacing: '0.06em',
                  }}
                >
                  {spineTitle}
                </span>
              </div>

              {/* Tranches papier texturées en strates de feuillets */}
              <div
                className="bds-face"
                style={{
                  width: bookDepth - 3,
                  top: overhang,
                  bottom: overhang,
                  left: 'auto',
                  right: -(halfDepth - 1.5 - overhang),
                  transform: 'rotateY(90deg)',
                  background:
                    'repeating-linear-gradient(to right, #E7E1D1 0px, #E7E1D1 1.4px, #FAF7EF 1.4px, #FAF7EF 2.8px), linear-gradient(90deg, #ECE7DA, #FAF7F0, #E8E2D2)',
                  borderTop: '1px solid #D5CFBF',
                  borderBottom: '1px solid #D5CFBF',
                  boxShadow: 'inset 0 0 8px rgba(15, 23, 42, 0.08)',
                }}
              />
              <div
                className="bds-face"
                style={{
                  height: bookDepth - 3,
                  left: 2,
                  right: overhang,
                  top: -(halfDepth - 1.5 - overhang),
                  bottom: 'auto',
                  transform: 'rotateX(90deg)',
                  background:
                    'repeating-linear-gradient(to bottom, #E5DFCF 0px, #E5DFCF 1.4px, #FAF7EF 1.4px, #FAF7EF 2.8px)',
                  border: '1px solid #D5CFBF',
                }}
              />
              <div
                className="bds-face"
                style={{
                  height: bookDepth - 3,
                  left: 2,
                  right: overhang,
                  top: 'auto',
                  bottom: -(halfDepth - 1.5 - overhang),
                  transform: 'rotateX(-90deg)',
                  background:
                    'repeating-linear-gradient(to bottom, #DDD6C5 0px, #DDD6C5 1.4px, #F3EEE1 1.4px, #F3EEE1 2.8px)',
                  border: '1px solid #D5CFBF',
                }}
              />

              {/* Page droite ouverte : SOMMAIRE réel + épaisseur des feuillets empilés */}
              <div
                className="bds-face overflow-hidden"
                style={{
                  backgroundColor: '#FAF8F3',
                  top: overhang,
                  bottom: overhang,
                  left: 2,
                  right: overhang,
                  transform: `translateZ(${halfDepth - 2.4}px)`,
                  borderRadius: '0 4px 4px 0',
                  borderRight: '1px solid #D7D0BE',
                  boxShadow: '3px 2px 0 #F1ECE0, 5px 4px 0 #E5DFCF, 7px 6px 0 #D8D1C0',
                }}
              >
                <div
                  className="w-full h-full flex flex-col justify-between"
                  style={{
                    padding: '20px 16px 15px 22px',
                    background:
                      'linear-gradient(90deg, rgba(15,23,42,0.22) 0%, rgba(15,23,42,0.05) 12%, rgba(255,255,255,0.4) 24%, transparent 45%), #FAF8F3',
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        borderBottom: '1.5px solid #EAB308',
                        paddingBottom: 6,
                        marginBottom: 11,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 800,
                          letterSpacing: '0.1em',
                          color: '#191970',
                        }}
                      >
                        SOMMAIRE
                      </span>
                      <span style={{ fontSize: 8, fontWeight: 700, color: '#B45309' }}>
                        {chapters.length > 0 ? `${chapters.length} chap.` : `${book.pages || ''} p.`}
                      </span>
                    </div>

                    {openPageChapters.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6.5 }}>
                        {openPageChapters.map((ch) => (
                          <div
                            key={ch.num}
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              gap: 4,
                              fontSize: 9,
                              lineHeight: 1.3,
                              color: '#334155',
                              paddingBottom: 2.5,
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
                                minWidth: 8,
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
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
                        {[
                          { label: '01. Introduction & bases', pg: '4' },
                          { label: '02. Fondamentaux essentiels', pg: '12' },
                          { label: '03. Méthodes & outils', pg: '24' },
                          { label: '04. Cas concrets guidés', pg: '36' },
                          { label: '05. Plan d’action pratique', pg: '48' },
                        ].map((row) => (
                          <div
                            key={row.label}
                            style={{
                              display: 'flex',
                              alignItems: 'baseline',
                              gap: 4,
                              fontSize: 9,
                              color: '#334155',
                            }}
                          >
                            <span style={{ fontWeight: 600 }}>{row.label}</span>
                            <span style={{ flex: 1, borderBottom: '1px dotted rgba(25,25,112,0.28)' }} />
                            <span style={{ color: '#191970', fontWeight: 800 }}>{row.pg}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    <p
                      style={{
                        marginTop: 12,
                        marginBottom: 0,
                        paddingTop: 7,
                        borderTop: '0.5px solid rgba(25, 25, 112, 0.12)',
                        fontSize: 8,
                        lineHeight: 1.4,
                        color: '#64748B',
                      }}
                    >
                      {narrative.sommaireSummary}
                    </p>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 8.5,
                      color: 'rgba(25, 25, 112, 0.58)',
                      fontWeight: 600,
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 165 }}>
                      {book.title}
                    </span>
                    <span>3</span>
                  </div>
                </div>
              </div>

              {/* Feuillets intermédiaires étagés à gauche pour montrer l'épaisseur réelle des pages */}
              <div
                style={{
                  position: 'absolute',
                  top: overhang + 1,
                  bottom: overhang + 1,
                  left: 2,
                  right: overhang + 1,
                  transform: `translateZ(${halfDepth - 0.6}px)`,
                  transformStyle: 'preserve-3d',
                  pointerEvents: 'none',
                }}
              >
                <div ref={leafFan1Ref} className="bds-mid-leaf">
                  <div
                    className="bds-face"
                    style={{
                      transform: 'rotateY(180deg)',
                      borderRadius: '3px 0 0 3px',
                      background:
                        'linear-gradient(270deg, rgba(15,23,42,0.12) 0%, transparent 18%), #F1ECE0',
                      borderLeft: '1px solid #D9D1BF',
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  position: 'absolute',
                  top: overhang + 0.5,
                  bottom: overhang + 0.5,
                  left: 2,
                  right: overhang + 0.5,
                  transform: `translateZ(${halfDepth - 1.1}px)`,
                  transformStyle: 'preserve-3d',
                  pointerEvents: 'none',
                }}
              >
                <div ref={leafFan2Ref} className="bds-mid-leaf">
                  <div
                    className="bds-face"
                    style={{
                      transform: 'rotateY(180deg)',
                      borderRadius: '3px 0 0 3px',
                      background:
                        'linear-gradient(270deg, rgba(15,23,42,0.14) 0%, transparent 18%), #F5F1E6',
                      borderLeft: '1px solid #DDD5C4',
                    }}
                  />
                </div>
              </div>

              {/* Page gauche ouverte (AVANT-PROPOS réellement fourni) + verso de feuillet */}
              <div
                style={{
                  position: 'absolute',
                  top: overhang,
                  bottom: overhang,
                  left: 2,
                  right: overhang,
                  transform: `translateZ(${halfDepth - 1.7}px)`,
                  transformStyle: 'preserve-3d',
                }}
              >
                <div ref={midLeafRef} className="bds-mid-leaf">
                  <div
                    className="bds-face flex flex-col justify-between"
                    style={{
                      transform: 'translateZ(0.25px)',
                      borderRadius: '0 3px 3px 0',
                      padding: 18,
                      background:
                        'linear-gradient(90deg, rgba(15,23,42,0.16) 0%, transparent 18%), #FAF8F3',
                      borderRight: '1px solid #E2DCCB',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 8, fontWeight: 800, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#B45309' }}>
                        MIDEESSI Learn
                      </span>
                      <p style={{ margin: '6px 0 0', fontSize: 10.5, fontWeight: 800, color: '#191970', lineHeight: 1.3 }}>
                        {book.title}
                      </p>
                      <p style={{ margin: '8px 0 0', fontSize: 8.5, lineHeight: 1.45, color: '#475569' }}>
                        Guide complet en accès direct : méthodes structurées, explications claires et applications concrètes.
                      </p>
                    </div>
                    <span style={{ fontSize: 8, color: 'rgba(25,25,112,0.55)', alignSelf: 'flex-end', fontWeight: 600 }}>2</span>
                  </div>

                  {/* Page gauche visible face au Sommaire : contenu éditorial riche & opaque */}
                  <div
                    className="bds-face flex flex-col justify-between"
                    style={{
                      transform: 'rotateY(180deg) translateZ(0.25px)',
                      borderRadius: '3px 0 0 3px',
                      padding: '20px 18px 15px 18px',
                      background:
                        'linear-gradient(270deg, rgba(15,23,42,0.18) 0%, rgba(247,243,234,0) 20%), #F7F3EA',
                      borderLeft: '1px solid #D8D1C0',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: '1.5px solid rgba(25,25,112,0.16)',
                          paddingBottom: 5,
                          marginBottom: 9,
                        }}
                      >
                        <p style={{ margin: 0, fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#191970' }}>
                          Avant-propos
                        </p>
                        <span style={{ fontSize: 7.5, fontWeight: 700, color: '#B45309' }}>
                          {categoryLabel}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: '0 0 10px',
                          fontSize: 8.5,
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
                          paddingLeft: 8,
                          marginBottom: 10,
                        }}
                      >
                        <p style={{ margin: '0 0 2px', fontSize: 7.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#191970' }}>
                          À l’issue de la lecture
                        </p>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 8,
                            lineHeight: 1.42,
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

                      <p style={{ margin: 0, fontSize: 7.5, fontWeight: 600, color: '#64748B' }}>
                        {[
                          book.pages ? `${book.pages} pages` : null,
                          chapters.length > 0 ? `${chapters.length} chapitres` : null,
                          book.level || null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8.5, color: 'rgba(25,25,112,0.58)', fontWeight: 600 }}>
                      <span>1</span>
                      <span>MIDEESSI Learn</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Couverture avant articulée */}
              <div className="bds-hinge" style={{ transform: `translateZ(${halfDepth}px)` }}>
                <div ref={frontLeafRef} className="bds-cover-leaf">
                  <div
                    className="bds-face overflow-hidden"
                    style={{
                      backgroundColor: '#191970',
                      borderRadius: '0 7px 7px 0',
                      transform: 'translateZ(0.6px)',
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
                        onDragStart={(e) => e.preventDefault()}
                        className="block w-full h-full object-cover select-none"
                      />
                    ) : (
                      <div className="w-full h-full p-5 flex flex-col justify-between" style={{ color: '#FAFAFA', backgroundColor: '#191970' }}>
                        <span className="text-xs font-bold uppercase" style={{ color: '#FFD700' }}>
                          {categoryLabel}
                        </span>
                        <p className="text-base font-bold leading-snug">{book.title}</p>
                        <span className="text-xs" style={{ color: 'rgba(255,255,255,0.75)' }}>{book.author || 'MIDEESSI Learn'}</span>
                      </div>
                    )}
                  </div>

                  {/* Garde intérieure crème opaque */}
                  <div
                    className="bds-face flex flex-col justify-between"
                    style={{
                      padding: 22,
                      transform: 'rotateY(180deg) translateZ(0.6px)',
                      borderRadius: '7px 0 0 7px',
                      background:
                        'linear-gradient(270deg, rgba(15,23,42,0.18) 0%, rgba(250,247,240,0) 22%), #F4F0E6',
                    }}
                  >
                    <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(25,25,112,0.58)' }}>
                      MIDEESSI Learn
                    </span>
                    <div>
                      <div style={{ width: 32, height: 2.5, backgroundColor: '#C5920A', marginBottom: 10 }} />
                      <p style={{ fontSize: 12.5, fontWeight: 700, color: '#191970', lineHeight: 1.32, margin: 0 }}>
                        {book.title}
                      </p>
                      <p style={{ fontSize: 10, color: '#64748B', marginTop: 6, marginBottom: 0 }}>
                        {[
                          book.pages ? `${book.pages} pages` : null,
                          chapters.length > 0 ? `${chapters.length} chapitres` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div ref={floorGlowRef} className="bds-floor-glow" />
          </div>

          {/* ACTE 1 (DROITE) : aligné exactement sur la même ligne que le livre à gauche, uniquement Lire & Acheter */}
          <div ref={heroCopyRef} className="bds-copy-right" style={{ opacity: 0 }}>
            <div className="bds-stack-md">
              <div className="bds-desktop-head">
                <p className="bds-kicker">
                  {[
                    categoryLabel,
                    book.pages ? `${book.pages} pages` : null,
                    book.level || null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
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

              {/* Uniquement les 2 boutons demandés : Lire et Acheter */}
              <div className="bds-cta-row">
                <button
                  type="button"
                  id="btn-read-pdf"
                  onClick={() => onRead()}
                  className="bds-btn-read"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Lire</span>
                </button>

                <button
                  type="button"
                  id="btn-buy-book"
                  onClick={onBuyOrDownload}
                  disabled={isDownloading}
                  className="bds-btn-buy"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {isDownloading
                      ? `${downloadProgress}%`
                      : downloadSuccess
                      ? 'Téléchargé ✓'
                      : `Acheter · ${priceLabel}`}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* ACTE 2 (GAUCHE) : Description du sommaire sans cadres de boutons, aligné sur le même axe horizontal */}
          <div ref={sommaireCopyRef} className="bds-copy-left" style={{ opacity: 0, pointerEvents: 'none' }}>
            <div className="bds-stack-md">
              <div className="bds-desktop-head">
                <p className="bds-sum-kicker">
                  {chapters.length > 0 ? `Sommaire · ${chapters.length} chapitres` : 'Vue d’ensemble'}
                </p>
                <h2 className="bds-sum-title">
                  Ce que tu vas découvrir page après page
                </h2>
              </div>

              <p className="bds-sum-desc">{narrative.sommaireSummary}</p>

              {chapters.length > 0 && (
                <div className="bds-chapters-list">
                  {(isMobile ? chapters.slice(0, 4) : chapters.slice(0, 8)).map((ch) => (
                    <button
                      key={ch.num}
                      type="button"
                      onClick={() => onRead(ch.page)}
                      className="bds-chapter-link"
                    >
                      <span style={{ fontWeight: 600, minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {ch.num}. {ch.title}
                      </span>
                      {ch.page && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'rgba(25,25,112,0.58)', flexShrink: 0 }}>
                          p. {ch.page}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            ref={scrollHintRef}
            type="button"
            onClick={scrollToSommaire}
            className="bds-scroll-hint"
          >
            <span>Glissez le livre en 3D · Défilez pour le sommaire ↓</span>
          </button>
        </div>
      </div>
    </section>
  );
}
