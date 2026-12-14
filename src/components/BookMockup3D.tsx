import { useEffect, useRef, useState } from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';

interface BookMockup3DProps {
  title: string;
  author?: string;
  category?: string;
  coverImage?: string;
  backCoverImage?: string;
  coverColor?: string;
  pages?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  showControls?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

const SIZE_DIMENSIONS = {
  sm: { width: 144, height: 225, depth: 18 },
  md: { width: 192, height: 300, depth: 24 },
  lg: { width: 216, height: 338, depth: 26 },
} as const;

/**
 * Interactive 6-face CSS 3D book mockup supporting drag rotation,
 * animated resting showcase motion, spine typography, page thickness,
 * and both front cover and real back cover artwork.
 */
export default function BookMockup3D({
  title,
  author = 'MIDEESSI Learn',
  category,
  coverImage,
  backCoverImage,
  coverColor = 'from-[#191970] to-[#2d2daa]',
  pages = 66,
  size = 'md',
  interactive = true,
  showControls = false,
  variant = 'light',
  className = '',
}: BookMockup3DProps) {
  const { width, height, depth: baseDepth } = SIZE_DIMENSIONS[size];
  // Slight thickness adjustment based on page count without distorting proportions
  const depth = Math.max(16, Math.min(30, Math.round(baseDepth * (0.85 + Math.min(pages, 160) / 400))));
  const half = depth / 2;

  const [rotY, setRotY] = useState(-22);
  const [rotX, setRotX] = useState(5);
  const [isDragging, setIsDragging] = useState(false);
  const [userControlled, setUserControlled] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const volumeRef = useRef<HTMLDivElement | null>(null);
  const currentAngleRef = useRef({ x: 5, y: -22 });
  const dragOrigin = useRef({ x: 0, rotY: -22 });

  // Gentle ambient oscillation mutated directly via ref so React never re-renders at 60fps
  useEffect(() => {
    if (!interactive || userControlled) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const swayY = -20 + Math.sin(elapsed * 0.85) * 9;
      const swayX = 5 + Math.cos(elapsed * 0.7) * 2.5;
      currentAngleRef.current = { x: swayX, y: swayY };
      if (volumeRef.current) {
        volumeRef.current.style.transform = `rotateX(${swayX.toFixed(2)}deg) rotateY(${swayY.toFixed(2)}deg)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [interactive, userControlled]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const startY = userControlled ? rotY : currentAngleRef.current.y;
    setUserControlled(true);
    setRotX(currentAngleRef.current.x);
    setRotY(startY);
    setIsDragging(true);
    dragOrigin.current = { x: e.clientX, rotY: startY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !interactive) return;
    const delta = e.clientX - dragOrigin.current.x;
    const nextY = dragOrigin.current.rotY + delta * 0.7;
    currentAngleRef.current.y = nextY;
    setRotY(nextY);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
  };

  const setPresetAngle = (y: number, x: number) => {
    setUserControlled(true);
    currentAngleRef.current = { x, y };
    setRotY(y);
    setRotX(x);
  };

  const resumeMotion = () => {
    setUserControlled(false);
  };

  const spineTitle = title.length > 26 ? `${title.slice(0, 24)}…` : title;
  const isDark = variant === 'dark';

  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex items-center justify-center ${
          interactive ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{
          width: width + 44,
          height: height + 26,
          perspective: '1200px',
          touchAction: 'pan-y',
        }}
        aria-label={interactive ? `Aperçu 3D interactif de ${title}` : title}
      >
        {/* Soft grounded contact shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 rounded-full blur-md"
          style={{
            width: width * 0.88,
            height: 18,
            background: isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(17, 24, 39, 0.22)',
          }}
        />

        {/* 6-face 3D volume */}
        <div
          ref={volumeRef}
          style={{
            position: 'relative',
            width,
            height,
            transformStyle: 'preserve-3d',
            transform: `rotateX(${rotX}deg) rotateY(${rotY}deg)`,
            transition: isDragging || !userControlled
              ? 'none'
              : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
            willChange: 'transform',
          }}
        >
          {/* 1. Front Cover */}
          <div
            className={`absolute inset-0 overflow-hidden rounded-r-md ${coverImage ? 'bg-[#0F172A]/10' : `bg-gradient-to-br ${coverColor}`}`}
            style={{
              transform: `translateZ(${half}px)`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              boxShadow: 'inset 3px 0 6px rgba(0,0,0,0.18)',
            }}
          >
            {coverImage ? (
              <img
                src={coverImage}
                alt={`Première de couverture : ${title}`}
                draggable={false}
                loading="eager"
                decoding="sync"
                className="relative z-[1] block w-full h-full object-cover"
                style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              />
            ) : (
              <div className="w-full h-full p-4 flex flex-col justify-between text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">
                  {category || 'MIDEESSI Learn'}
                </span>
                <div className="space-y-2">
                  <BookOpen className="w-8 h-8 text-[#FFD700]" />
                  <p className="text-sm font-bold leading-snug">{title}</p>
                </div>
                <span className="text-[11px] text-white/75">{author}</span>
              </div>
            )}
            {/* Subtle binding crease shadow on left edge */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-3"
              style={{
                background:
                  'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.14) 45%, transparent 100%)',
              }}
            />
          </div>

          {/* 2. Back Cover (real last page or branded fallback) */}
          <div
            className="absolute inset-0 overflow-hidden rounded-l-md bg-[#191970]"
            style={{
              transform: `rotateY(180deg) translateZ(${half}px)`,
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {backCoverImage ? (
              <img
                src={backCoverImage}
                alt={`Quatrième de couverture : ${title}`}
                draggable={false}
                loading="eager"
                decoding="sync"
                className="relative z-[1] block w-full h-full object-cover"
                style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              />
            ) : (
              <div className="w-full h-full p-5 flex flex-col justify-between bg-[#191970] text-white">
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFD700]">
                    MIDEESSI Learn
                  </p>
                  <p className="text-sm font-bold leading-snug">{title}</p>
                  <p className="text-xs text-white/80">
                    Un guide édité par {author}. Retrouvez nos ressources pratiques sur mideessi.com.
                  </p>
                </div>
                <div className="border-t border-white/15 pt-3 text-[11px] text-white/70">
                  {pages} pages · MIDEESSI TECH SARL
                </div>
              </div>
            )}
          </div>

          {/* 3. Spine Left */}
          <div
            className="absolute top-0 bottom-0 flex items-center justify-center bg-[#191970]"
            style={{
              width: depth,
              left: -half,
              transformOrigin: 'center center',
              transform: 'rotateY(-90deg)',
              backfaceVisibility: 'hidden',
            }}
          >
            <span
              className="font-bold uppercase tracking-widest text-[#FFD700] whitespace-nowrap"
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                fontSize: '11px',
              }}
            >
              {spineTitle}
            </span>
          </div>

          {/* 4. Right Paper Fore-edge */}
          <div
            className="absolute top-[3px] bottom-[3px]"
            style={{
              width: depth - 2,
              right: -(half - 1),
              transformOrigin: 'center center',
              transform: 'rotateY(90deg)',
              backfaceVisibility: 'hidden',
              backgroundColor: '#F4F1EA',
              borderTop: '1px solid #D6D1C4',
              borderBottom: '1px solid #D6D1C4',
              backgroundImage:
                'linear-gradient(90deg, rgba(0,0,0,0.08) 0%, transparent 22%, rgba(0,0,0,0.05) 45%, transparent 65%, rgba(0,0,0,0.06) 82%, transparent 100%)',
            }}
          />

          {/* 5. Top Paper Edge */}
          <div
            className="absolute left-[2px] right-[2px]"
            style={{
              height: depth - 2,
              top: -(half - 1),
              transformOrigin: 'center center',
              transform: 'rotateX(90deg)',
              backfaceVisibility: 'hidden',
              backgroundColor: '#EFECE3',
              border: '1px solid #D6D1C4',
            }}
          />

          {/* 6. Bottom Paper Edge */}
          <div
            className="absolute left-[2px] right-[2px]"
            style={{
              height: depth - 2,
              bottom: -(half - 1),
              transformOrigin: 'center center',
              transform: 'rotateX(-90deg)',
              backfaceVisibility: 'hidden',
              backgroundColor: '#EFECE3',
              border: '1px solid #D6D1C4',
            }}
          />
        </div>
      </div>

      {/* Interactive View Angle Controls */}
      {showControls && interactive && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {[
            { label: 'Couverture', y: -22, x: 5 },
            { label: 'Dos relié', y: 90, x: 2 },
            { label: '4e de couv.', y: -180, x: 0 },
          ].map((preset) => {
            const angularDiff = Math.abs((((rotY - preset.y) % 360) + 540) % 360 - 180);
            const isActive = userControlled && angularDiff < 18;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setPresetAngle(preset.y, preset.x);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  isDark
                    ? isActive
                      ? 'bg-[#FFD700] text-[#191970]'
                      : 'bg-white/10 text-white hover:bg-white/20'
                    : isActive
                    ? 'bg-[#191970] text-white'
                    : 'bg-[#F3F4F6] text-[#191970] hover:bg-[#E5E7EB]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {userControlled && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                resumeMotion();
              }}
              title="Relancer l'animation douce"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                isDark
                  ? 'bg-white/10 text-white/85 hover:bg-white/20'
                  : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111111]'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              Auto
            </button>
          )}
        </div>
      )}
    </div>
  );
}
