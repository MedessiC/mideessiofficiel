import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Indicateur de chargement fluide MIDEESSI V3 à chaque changement de route :
 * - Barre de progression fine (#191970) en haut de l'écran
 * - Voile rapide avec logo MIDEESSI + anneau #191970 (cohérent avec PageLoader)
 */
export default function RouteChangeLoader() {
  const { pathname } = useLocation();
  const isFirstRender = useRef(true);
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return undefined;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setVisible(true);
    setFading(false);
    setProgress(25);

    const raf1 = window.requestAnimationFrame(() => {
      setProgress(78);
    });

    const completeTimer = window.setTimeout(
      () => {
        setProgress(100);
        setFading(true);
      },
      prefersReducedMotion ? 120 : 260,
    );

    const hideTimer = window.setTimeout(
      () => {
        setVisible(false);
        setFading(false);
        setProgress(0);
      },
      prefersReducedMotion ? 180 : 440,
    );

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(completeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [pathname]);

  if (!visible) return null;

  return (
    <>
      {/* Barre de progression supérieure MIDEESSI */}
      <div
        className="fixed top-0 left-0 right-0 z-[10000] h-[2.5px] bg-transparent pointer-events-none"
        aria-hidden="true"
      >
        <div
          className="h-full bg-[#191970] transition-all duration-200 ease-out"
          style={{
            width: `${progress}%`,
            opacity: fading ? 0 : 1,
          }}
        />
      </div>

      {/* Voile loader rapide centré */}
      <div
        className={`fixed inset-0 z-[9997] flex flex-col items-center justify-center gap-4 bg-[#FAFAFA]/92 backdrop-blur-[2px] pointer-events-none transition-opacity duration-200 ${
          fading ? 'opacity-0' : 'opacity-100'
        }`}
        role="status"
        aria-live="polite"
        aria-label="Chargement de la page"
      >
        <img
          src="/mideessi-light.webp"
          alt="MIDEESSI"
          className="h-8 w-auto object-contain select-none"
          loading="eager"
          decoding="sync"
        />
        <div
          className="w-8 h-8 rounded-full border-[2.5px] border-[#E5E7EB] border-t-[#191970] animate-spin"
          style={{ animationDuration: '0.7s' }}
        />
      </div>
    </>
  );
}
