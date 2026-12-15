import { useEffect, useRef } from 'react';

export interface PresenterState {
  /** 0 = hidden below/translucent, 1 = standing upright in frame */
  enter: number;
  /** true once scroll triggers the talking animation (plays once, never loops!) */
  playTalk: boolean;
  /** 0 = talk clip visible, 1 = scrubbed drop-catch clip visible */
  dropMix: number;
  /** 0..1 exact scroll scrub position through presenter-drop.mp4 */
  dropProgress: number;
  /** alpha fade during Act 4 -> 5 transition */
  opacity: number;
  /** Output written each frame by presenter video clock for exact bubble lip-sync */
  talkTime?: number;
  talkEnded?: boolean;
}

export interface HandAnchor {
  /** Normalized horizontal screen coordinate (0..1 across viewport) */
  xNorm: number;
  /** Normalized vertical screen coordinate (0..1 across viewport) */
  yNorm: number;
  /** Suggested visual scale factor of the held 3D phone */
  scale: number;
}

export interface PresenterVideoSources {
  talkMp4?: string;
  dropMp4?: string;
  poster?: string;
}

interface SiteWebPresenterCanvasProps {
  /** Live mutable state driven by the choreography RAF loop (zero React re-renders at 60fps) */
  stateRef: React.MutableRefObject<PresenterState>;
  /** Populated each frame with exact handoff coordinates for the Three.js 3D phone */
  handAnchorRef: React.MutableRefObject<HandAnchor>;
  /** Google Flow / Veo 3.1-Lite rendered clips on pure #FFFFFF blended seamlessly via multiply */
  videoSources?: PresenterVideoSources;
  /** Mobile viewport layout hint */
  isMobile: boolean;
  /** Optional React node rendered cleanly right above the presenter's head (single pop bubble) */
  bubbleSlot?: React.ReactNode;
}

const DEFAULT_SOURCES: Required<PresenterVideoSources> = {
  talkMp4: '/media/presenter-talk-screen.mp4',
  dropMp4: '/media/presenter-drop.mp4',
  poster: '/media/presenter-talk-poster.jpg',
};

export default function SiteWebPresenterCanvas({
  stateRef,
  handAnchorRef,
  videoSources,
  isMobile,
  bubbleSlot,
}: SiteWebPresenterCanvasProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const talkRef = useRef<HTMLVideoElement | null>(null);
  const dropRef = useRef<HTMLVideoElement | null>(null);
  const blinkRef = useRef<HTMLImageElement | null>(null);
  const talkStartedRef = useRef<boolean>(false);

  const talkSrc = videoSources?.talkMp4 || DEFAULT_SOURCES.talkMp4;
  const dropSrc = videoSources?.dropMp4 || DEFAULT_SOURCES.dropMp4;
  const posterSrc = videoSources?.poster || DEFAULT_SOURCES.poster;

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastSeekTime = -1;
    let curDropT = 0;
    let curDropMix = 0;
    // Living idle blink scheduler (natural blinks every 2.8s - 4.8s + occasional double-blink!)
    let nextBlinkAt = performance.now() + 2400;
    let blinkStartAt = -1;
    let doubleBlinkQueued = false;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const st = stateRef.current;
      const wrap = wrapRef.current;
      const frame = frameRef.current;
      const talk = talkRef.current;
      const drop = dropRef.current;
      const blinkEl = blinkRef.current;

      // Update handoff anchor matching the bottom drop point of the smartphone (left-aligned on desktop)
      handAnchorRef.current = {
        xNorm: isMobile ? 0.36 : 0.21,
        yNorm: isMobile ? 0.72 : 0.78,
        scale: isMobile ? 0.85 : 1.0,
      };

      if (wrap) {
        const yOffset = (1 - st.enter) * 28;
        const scl = 0.965 + st.enter * 0.035;
        const alpha = Math.max(0, Math.min(1, st.enter * st.opacity));
        wrap.style.opacity = alpha.toFixed(3);
        wrap.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scl.toFixed(4)})`;
        wrap.style.visibility = alpha < 0.01 ? 'hidden' : 'visible';
      }

      if (talk && drop) {
        // Exponentially damp BOTH crossfade mix and scrub timeline for buttery cinema-fluid motion!
        const mixLerp = 1 - Math.exp(-10 * dt);
        curDropMix += (st.dropMix - curDropMix) * mixLerp;
        if (Math.abs(st.dropMix - curDropMix) < 0.002) curDropMix = st.dropMix;

        const dropLerp = 1 - Math.exp(-9 * dt);
        curDropT += (st.dropProgress - curDropT) * dropLerp;

        talk.style.opacity = Math.max(0, Math.min(1, 1 - curDropMix)).toFixed(3);
        drop.style.opacity = Math.max(0, Math.min(1, curDropMix)).toFixed(3);

        // Play talking clip EXACTLY ONCE at a calm 0.58x pace (~6.8s total) — never autoplay, never loop!
        if (curDropMix < 0.15 && st.playTalk && !talkStartedRef.current) {
          talkStartedRef.current = true;
          talk.playbackRate = 0.58;
          talk.play().catch(() => {});
        } else if (curDropMix > 0.92 && !talk.paused) {
          talk.pause();
        }
        if (talk.playbackRate !== 0.58) {
          talk.playbackRate = 0.58;
        }
        st.talkTime = talk.currentTime;
        st.talkEnded = talk.ended;

        // Scrub the ALL-INTRA Google Flow drop-catch video smoothly at 60fps!
        if (drop.readyState >= 2 && Number.isFinite(drop.duration) && drop.duration > 0) {
          const targetT = Math.max(0, Math.min(drop.duration - 0.04, curDropT * (drop.duration - 0.04)));
          if (Math.abs(targetT - lastSeekTime) > 0.008) {
            lastSeekTime = targetT;
            try {
              drop.currentTime = targetT;
            } catch {
              // ignore transient seek before buffer ready
            }
          }
        }

        // Living idle animation whenever NOT actively talking or dropping (she blinks & breathes naturally!)
        const isIdle = curDropMix < 0.08 && (!talkStartedRef.current || talk.ended || talk.paused);
        if (frame) {
          const breathStrength = isIdle ? 1 : Math.max(0, 1 - curDropMix * 4);
          const sec = now * 0.001;
          const breath = Math.sin(sec * 1.48) * 0.5 + 0.5;
          const sway = Math.sin(sec * 0.84) * 0.24 * breathStrength;
          const sy = 1 + breath * 0.0055 * breathStrength;
          const ty = -breath * 1.8 * breathStrength;
          frame.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scaleY(${sy.toFixed(4)}) rotate(${sway.toFixed(3)}deg)`;
        }

        if (blinkEl) {
          if (isIdle && talk.ended) {
            if (blinkStartAt < 0 && now >= nextBlinkAt) {
              blinkStartAt = now;
            }
            if (blinkStartAt >= 0) {
              const elapsed = now - blinkStartAt;
              // Crisp ~175ms natural Pixar blink (fast close -> tiny hold -> fast open)
              if (elapsed < 60) {
                blinkEl.style.opacity = (elapsed / 60).toFixed(2);
              } else if (elapsed < 115) {
                blinkEl.style.opacity = '1';
              } else if (elapsed < 185) {
                blinkEl.style.opacity = (1 - (elapsed - 115) / 70).toFixed(2);
              } else {
                blinkEl.style.opacity = '0';
                blinkStartAt = -1;
                if (doubleBlinkQueued) {
                  doubleBlinkQueued = false;
                  nextBlinkAt = now + 220;
                } else {
                  doubleBlinkQueued = Math.random() < 0.22;
                  nextBlinkAt = now + 2800 + Math.random() * 2100;
                }
              }
            }
          } else {
            blinkEl.style.opacity = '0';
            blinkStartAt = -1;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isMobile, stateRef, handAnchorRef]);

  return (
    <div ref={wrapRef} className="sw-presenter-inline" style={{ opacity: 0 }}>
      {bubbleSlot}
      <div ref={frameRef} className="sw-presenter-frame" aria-hidden="true">
        {/* Talking Presenter — scroll-triggered, plays ONCE (no autoPlay, no loop), stops on thumbs-up frame */}
        <video
          ref={talkRef}
          src={talkSrc}
          poster={posterSrc}
          muted
          playsInline
          preload="auto"
          className="sw-presenter-media"
        />

        {/* Living eye-blink micro-overlay (3.5 KB WebP, aligned to final thumbs-up frame!) */}
        <img
          ref={blinkRef}
          src="/media/presenter-blink-overlay.webp"
          alt=""
          className="sw-presenter-blink"
          style={{ opacity: 0 }}
        />

        {/* Scroll-Scrubbed Drop & Catch Reflex (Google Flow Veo 3.1-Lite) */}
        <video
          ref={dropRef}
          src={dropSrc}
          muted
          playsInline
          preload="auto"
          className="sw-presenter-media sw-presenter-drop"
          style={{ opacity: 0 }}
        />
      </div>
    </div>
  );
}
