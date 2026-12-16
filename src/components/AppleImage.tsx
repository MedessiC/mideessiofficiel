import { useEffect, useRef, useState, type ImgHTMLAttributes } from 'react';

interface AppleImageProps extends ImgHTMLAttributes<HTMLImageElement> {
  /** Set true for above-the-fold hero images (disables lazy loading). */
  eager?: boolean;
  /** Optional wrapper shift in px during entrance (default 12). */
  offsetY?: number;
}

/**
 * Lightweight Apple-style image loader:
 * - Native lazy loading & async decoding for below-the-fold images
 * - Calm GPU opacity + subtle scale/translate settle on reveal
 * - Fails open on error or cached images and respects reduced motion
 */
export default function AppleImage({
  eager = false,
  offsetY = 12,
  className = '',
  style,
  loading,
  decoding,
  onLoad,
  onError,
  ...rest
}: AppleImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [inView, setInView] = useState(() => eager || typeof IntersectionObserver === 'undefined');
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [rest.src]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (eager || inView) return;
    const node = imgRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px 0px', threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, inView]);

  const visible = reducedMotion || (loaded && inView);

  return (
    <img
      {...rest}
      ref={imgRef}
      loading={loading ?? (eager ? 'eager' : 'lazy')}
      decoding={decoding ?? 'async'}
      className={className}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setLoaded(true);
        onError?.(e);
      }}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transform: visible
          ? style?.transform ?? 'translate3d(0, 0, 0) scale(1)'
          : `translate3d(0, ${offsetY}px, 0) scale(0.985)`,
        transition: reducedMotion
          ? 'none'
          : 'opacity 600ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: visible ? 'auto' : 'opacity, transform',
      }}
    />
  );
}
