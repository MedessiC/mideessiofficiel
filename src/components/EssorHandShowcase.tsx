import { useEffect, useRef, useState } from 'react';

type PlaybackPhase = 'idle' | 'choreo' | 'playing' | 'done';

const SPINNER_SPOKES = Array.from({ length: 12 }, (_, i) => ({
  deg: i * 30,
  delay: `${(-0.96 + i * 0.08).toFixed(2)}s`,
}));

const FALLBACK_SCREENS = [
  '/essor-screens/home.webp',
  '/essor-screens/blehoun.webp',
  '/essor-screens/momo.webp',
  '/essor-screens/jeux.webp',
  '/essor-screens/outro.webp',
];

/**
 * Interactive Apple-style showcase:
 * 1) Standalone titanium phone floats tilted on the left with black OLED screen + radial iPhone loader
 * 2) Frosted translucent glass hand emerges from below to grasp it
 * 3) Hand pulls the phone smoothly to center as essor.bj Light Mode lights up and plays through to the white finale
 */
export function EssorHandShowcase({
  videoWebm = '/essor-demo.webm',
  videoMp4 = '/essor-demo.mp4',
  posterSrc = '/essor-demo-poster.webp',
  phoneSoloSrc = '/essor-phone-solo.webp',
  handOnlySrc = '/essor-hand-only.webp',
  handFullSrc = '/essor-hand-frosted.webp',
  logoSrc = '/projects/essor-logo.png',
  alt = "Démonstration réelle d'essor.bj sur iPhone 17 Pro Max",
}: {
  videoWebm?: string;
  videoMp4?: string;
  posterSrc?: string;
  phoneSoloSrc?: string;
  handOnlySrc?: string;
  handFullSrc?: string;
  logoSrc?: string;
  alt?: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const floorLayerRef = useRef<HTMLDivElement>(null);
  const haloLayerRef = useRef<HTMLDivElement>(null);
  const subjectLayerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<PlaybackPhase>('idle');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [videoHasFrames, setVideoHasFrames] = useState(false);
  const [fallbackStep, setFallbackStep] = useState(0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', 'true');
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setPhase('done');
        setFallbackStep(FALLBACK_SCREENS.length - 1);
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || reducedMotion) return;

    let started = false;
    let playTimer: ReturnType<typeof setTimeout> | undefined;
    let fallbackInterval: ReturnType<typeof setInterval> | undefined;
    let videoUnlocked = false;

    const tryStartVideo = () => {
      const video = videoRef.current;
      if (!video || videoUnlocked) return;
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute('muted', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', 'true');

      if (video.ended || video.currentTime > 0.25) {
        try {
          video.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is ready on strict mobile browsers
        }
      }

      const p = video.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          videoUnlocked = true;
          setPhase('playing');
          if (fallbackInterval) {
            clearInterval(fallbackInterval);
            fallbackInterval = undefined;
          }
        }).catch(() => {
          // Low Power Mode or strict autoplay block: keep animated storyboard running without black screen
        });
      }
    };

    const startFallbackStoryboard = () => {
      if (fallbackInterval || videoUnlocked) return;
      fallbackInterval = setInterval(() => {
        setFallbackStep((prev) => {
          if (prev >= FALLBACK_SCREENS.length - 1) {
            if (fallbackInterval) {
              clearInterval(fallbackInterval);
              fallbackInterval = undefined;
            }
            setPhase((curr) => (curr === 'idle' ? 'done' : curr));
            return prev;
          }
          return prev + 1;
        });
      }, 1750);
    };

    const onFirstGesture = () => {
      if (!started || videoUnlocked) return;
      tryStartVideo();
    };

    window.addEventListener('touchstart', onFirstGesture, { passive: true });
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });

    const observer = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        setPhase('choreo');

        // Prime load immediately while boot animation begins
        const video = videoRef.current;
        if (video && video.readyState === 0) {
          try {
            video.load();
          } catch {
            // ignore
          }
        }

        // Begin live essor.bj playback smoothly as the phone pulls centered & lights up
        playTimer = setTimeout(() => {
          tryStartVideo();
          startFallbackStoryboard();
        }, 1150);
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      window.removeEventListener('touchstart', onFirstGesture);
      window.removeEventListener('pointerdown', onFirstGesture);
      if (playTimer) clearTimeout(playTimer);
      if (fallbackInterval) clearInterval(fallbackInterval);
    };
  }, [reducedMotion]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

    if (floorLayerRef.current) {
      floorLayerRef.current.style.transform = `translate3d(${(nx * 5).toFixed(1)}px, ${(ny * 2.2).toFixed(1)}px, 0)`;
    }
    if (haloLayerRef.current) {
      haloLayerRef.current.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 4.5).toFixed(1)}px, 0)`;
    }
    if (subjectLayerRef.current) {
      subjectLayerRef.current.style.transform = `translate3d(${(nx * 16).toFixed(1)}px, ${(ny * 7).toFixed(1)}px, 0)`;
    }
  };

  const handleMouseLeave = () => {
    [floorLayerRef.current, haloLayerRef.current, subjectLayerRef.current].forEach((node) => {
      if (node) node.style.transform = 'translate3d(0, 0, 0)';
    });
  };

  const runChoreo = !reducedMotion && phase !== 'idle';

  return (
    <div
      ref={stageRef}
      aria-label={alt}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="essor-depth-stage relative w-full overflow-hidden flex items-center justify-center select-none"
    >
      <style>{`
        .essor-depth-stage {
          height: 270px;
        }
        @media (min-width: 640px) {
          .essor-depth-stage { height: 325px; }
        }
        @media (min-width: 768px) {
          .essor-depth-stage { height: 350px; }
        }

        /* iPhone radial loading spinner */
        @keyframes essorIosSpin {
          0%   { opacity: 1; }
          100% { opacity: 0.16; }
        }
        .essor-ios-spinner {
          position: relative;
          width: 24px;
          height: 24px;
        }
        .essor-ios-spinner span {
          position: absolute;
          left: 50%;
          top: 0;
          width: 2px;
          height: 6.5px;
          margin-left: -1px;
          border-radius: 2px;
          background: #FFFFFF;
          transform-origin: center 12px;
          animation: essorIosSpin 960ms linear infinite;
        }

        /* Chorégraphie gauche -> centre (adaptée mobile 375px & desktop) */
        @keyframes essorRigPullLeftMobile {
          0%, 50% { transform: translate3d(-34px, -14px, 0) rotate(-7.5deg) scale(0.92); }
          100%    { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes essorRigPullLeftDesktop {
          0%, 50% { transform: translate3d(-52px, -18px, 0) rotate(-7.5deg) scale(0.92); }
          100%    { transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
        }
        @keyframes essorHandRise {
          0%, 20%   { transform: translate3d(-10px, 145%, 0) scale(0.97); opacity: 0; }
          32%       { opacity: 1; }
          54%, 100% { transform: translate3d(0, 0, 0) scale(1); opacity: 1; }
        }
        @keyframes essorFullHandFadeIn {
          0%, 49%   { opacity: 0; }
          58%, 100% { opacity: 1; }
        }
        @keyframes essorBootFadeOut {
          0%, 66%   { opacity: 1; }
          85%, 100% { opacity: 0; pointer-events: none; }
        }

        .essor-rig-idle {
          transform: translate3d(-34px, -14px, 0) rotate(-7.5deg) scale(0.92);
        }
        .essor-rig-pull {
          animation: essorRigPullLeftMobile 1650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (min-width: 640px) {
          .essor-rig-idle {
            transform: translate3d(-52px, -18px, 0) rotate(-7.5deg) scale(0.92);
          }
          .essor-rig-pull {
            animation: essorRigPullLeftDesktop 1650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }
        }

        .essor-hand-rise {
          animation: essorHandRise 1650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .essor-full-hand-in {
          animation: essorFullHandFadeIn 1650ms ease-out forwards;
        }
        .essor-boot-out {
          animation: essorBootFadeOut 1650ms ease-out forwards;
        }

        @keyframes essorHaloBreathe {
          0%   { transform: translate(-50%, 0) scale(0.96); opacity: 0.54; }
          50%  { transform: translate(-50%, -6px) scale(1.05); opacity: 0.82; }
          100% { transform: translate(-50%, 0) scale(0.96); opacity: 0.54; }
        }
        .essor-halo-breathe {
          animation: essorHaloBreathe 6.5s ease-in-out infinite;
        }

        @keyframes essorBokehFloat {
          0%   { transform: translate3d(0, 12px, 0) scale(0.85); opacity: 0; }
          35%  { opacity: 0.55; }
          70%  { opacity: 0.4; }
          100% { transform: translate3d(0, -28px, 0) scale(1.1); opacity: 0; }
        }
        .essor-bokeh-dot {
          animation: essorBokehFloat 7s ease-in-out infinite;
        }

        .essor-parallax {
          transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }

        @media (prefers-reduced-motion: reduce) {
          .essor-rig-pull,
          .essor-hand-rise,
          .essor-full-hand-in,
          .essor-boot-out,
          .essor-halo-breathe,
          .essor-bokeh-dot,
          .essor-ios-spinner span {
            animation: none !important;
          }
          .essor-rig-idle {
            transform: none !important;
          }
        }
      `}</style>

      {/* PLAN 0 : Horizon courbe sombre mat façon scène Apple (aucune grille carrée) */}
      <div
        ref={floorLayerRef}
        className="essor-parallax pointer-events-none absolute z-0"
        style={{
          left: '-18%',
          right: '-18%',
          bottom: 0,
          height: '36%',
          borderTopLeftRadius: '100%',
          borderTopRightRadius: '100%',
          background: 'radial-gradient(75% 100% at 50% 0%, #101845 0%, #06091B 68%, #040612 100%)',
          borderTop: '1px solid rgba(165, 180, 252, 0.22)',
          boxShadow: '0 -20px 60px rgba(99, 102, 241, 0.16)',
        }}
      />

      {/* PLAN 1 : Halo doux derrière le verre dépoli + subtiles lueurs flottantes */}
      <div ref={haloLayerRef} className="essor-parallax pointer-events-none absolute inset-0 z-10">
        <div
          className="essor-halo-breathe absolute rounded-full"
          style={{
            left: '50%',
            top: '20%',
            width: 'clamp(250px, 34vw, 340px)',
            height: '220px',
            filter: 'blur(42px)',
            background:
              'radial-gradient(circle, rgba(129, 140, 248, 0.52) 0%, rgba(245, 158, 11, 0.18) 48%, transparent 74%)',
          }}
        />
        <span
          className="essor-bokeh-dot absolute rounded-full"
          style={{ left: '24%', bottom: '32%', width: '6px', height: '6px', backgroundColor: 'rgba(165, 180, 252, 0.6)', animationDelay: '0s' }}
        />
        <span
          className="essor-bokeh-dot absolute rounded-full"
          style={{ right: '25%', bottom: '38%', width: '8px', height: '8px', backgroundColor: 'rgba(252, 211, 77, 0.5)', animationDelay: '2.2s' }}
        />
        <span
          className="essor-bokeh-dot absolute rounded-full"
          style={{ left: '34%', bottom: '22%', width: '6px', height: '6px', backgroundColor: 'rgba(255, 255, 255, 0.4)', animationDelay: '4.1s' }}
        />
      </div>

      {/* PLAN 2 (PARALLAXE EXTERNE + RIG CHORÉGRAPHIÉ INTERNE 813×922) */}
      <div
        ref={subjectLayerRef}
        className="essor-parallax relative z-20 flex items-start justify-center h-full"
        style={{ alignSelf: 'flex-start' }}
      >
        <div
          className={`relative shrink-0 ${
            reducedMotion ? '' : runChoreo ? 'essor-rig-pull' : 'essor-rig-idle'
          }`}
          style={{
            aspectRatio: '813 / 922',
            height: '112%',
            marginTop: '8px',
            filter: 'drop-shadow(0 20px 36px rgba(0, 0, 0, 0.58))',
          }}
        >
          {/* COUCHE 1 (z-10) : La main seule qui sort du bas pour saisir le téléphone incliné */}
          <img
            src={handOnlySrc}
            alt=""
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 w-full h-full object-contain z-10 ${
              runChoreo ? 'essor-hand-rise' : ''
            }`}
            style={
              reducedMotion
                ? { opacity: 1 }
                : runChoreo
                ? undefined
                : { transform: 'translate3d(-10px, 145%, 0)', opacity: 0 }
            }
          />

          {/* COUCHE 2 (z-20) : Écran iPhone 17 Pro Max (Dynamic Island + vidéo Mode Clair + secours animé iOS) */}
          <div
            className="absolute overflow-hidden z-20"
            style={{
              left: '28.78%',
              top: '3.15%',
              width: '36.04%',
              height: '68.76%',
              borderRadius: '18px',
              backgroundColor: '#05070E',
            }}
          >
            {/* Dynamic Island authentique iPhone 17 Pro Max */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 flex items-center justify-end px-1.5"
              style={{
                top: '5px',
                width: '30%',
                height: '9px',
                borderRadius: '999px',
                backgroundColor: '#030408',
                boxShadow: 'inset 0 0 0 0.5px rgba(255, 255, 255, 0.16)',
              }}
            >
              <span
                style={{
                  width: '4.5px',
                  height: '4.5px',
                  borderRadius: '999px',
                  background: 'radial-gradient(circle at 35% 35%, #3B82F6 0%, #0B1538 65%, #030408 100%)',
                }}
              />
            </div>

            {/* Couche secours Mode Clair animée (anti-écran noir sur iOS Mode Économie d’énergie) */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-0 overflow-hidden"
              style={{ backgroundColor: '#FFFFFF' }}
            >
              {FALLBACK_SCREENS.map((src, idx) => {
                const isActive = idx === fallbackStep;
                const isPast = idx < fallbackStep;
                return (
                  <img
                    key={src}
                    src={src}
                    alt=""
                    loading="eager"
                    className="absolute inset-0 w-full h-full object-cover object-top"
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive
                        ? 'translate3d(0, 0, 0) scale(1)'
                        : isPast
                        ? 'translate3d(0, -10px, 0) scale(0.98)'
                        : 'translate3d(0, 14px, 0) scale(1.02)',
                      transition: 'opacity 420ms ease, transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                );
              })}
            </div>

            {/* Vidéo HTML5 réelle (MP4 H.264 Main en premier pour iOS/macOS Safari) */}
            <video
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              poster={posterSrc}
              onTimeUpdate={(e) => {
                if (!videoHasFrames && e.currentTarget.currentTime > 0.04) {
                  setVideoHasFrames(true);
                }
              }}
              onPlaying={() => {
                setPhase('playing');
              }}
              onEnded={() => setPhase('done')}
              className="relative z-10 w-full h-full object-cover object-top"
              style={{
                opacity: videoHasFrames ? 1 : 0,
                transition: 'opacity 220ms ease',
              }}
            >
              <source src={videoMp4} type="video/mp4" />
              <source src={videoWebm} type="video/webm" />
            </video>

            {!reducedMotion && (
              <div
                aria-hidden="true"
                className={`absolute inset-0 flex flex-col items-center justify-center gap-3 z-20 ${
                  runChoreo ? 'essor-boot-out' : ''
                }`}
                style={{
                  backgroundColor: '#05070E',
                  transform: 'translate3d(0, 0, 0)',
                }}
              >
                <img
                  src={logoSrc}
                  alt=""
                  className="w-6 h-6 rounded-md opacity-90 object-cover"
                />
                <div className="essor-ios-spinner">
                  {SPINNER_SPOKES.map((sp) => (
                    <span
                      key={sp.deg}
                      style={{
                        transform: `rotate(${sp.deg}deg)`,
                        animationDelay: sp.delay,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* COUCHE 3 (z-30) : Châssis titane solo propre pendant la flottaison en l'air */}
          <img
            src={phoneSoloSrc}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-contain z-30"
          />

          {/* COUCHE 4 (z-40) : Sculpture unifiée main+doigts sur la tranche dès la saisie */}
          <img
            src={handFullSrc}
            alt=""
            aria-hidden="true"
            className={`pointer-events-none relative w-full h-full object-contain z-40 ${
              runChoreo ? 'essor-full-hand-in' : ''
            }`}
            style={
              reducedMotion ? { opacity: 1 } : runChoreo ? undefined : { opacity: 0 }
            }
          />
        </div>
      </div>
    </div>
  );
}
