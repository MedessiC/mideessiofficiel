import { Link } from 'react-router-dom';
import AppleImage from './AppleImage';
import {
  Bot,
  Braces,
  Cloud,
  Code2,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Laptop,
  Layers,
  Monitor,
  Rocket,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tablet,
  Terminal,
  Wand2,
  Zap,
  type LucideIcon,
} from 'lucide-react';

interface MicodeHeroSectionProps {
  enrollHref?: string;
  programHref?: string;
  onProgramClick?: () => void;
}

interface BackdropItem {
  label: string;
  Icon?: LucideIcon;
}

const BACKDROP_ROWS: { speed: string; reverse?: boolean; items: BackdropItem[] }[] = [
  {
    speed: '54s',
    items: [
      { label: '</>', Icon: Code2 },
      { label: 'HTML' },
      { label: 'IA', Icon: Sparkles },
      { label: 'Mobile', Icon: Smartphone },
      { label: 'CSS' },
      { label: 'Git', Icon: GitBranch },
      { label: 'Terminal', Icon: Terminal },
      { label: 'Web', Icon: Globe },
    ],
  },
  {
    speed: '68s',
    reverse: true,
    items: [
      { label: 'Prompt', Icon: Bot },
      { label: 'JS' },
      { label: 'Ordi', Icon: Laptop },
      { label: 'API', Icon: Braces },
      { label: 'Cloud', Icon: Cloud },
      { label: 'BDD', Icon: Database },
      { label: 'Tablette', Icon: Tablet },
      { label: 'UI', Icon: Layers },
    ],
  },
  {
    speed: '60s',
    items: [
      { label: 'Code', Icon: FileCode2 },
      { label: 'REACT' },
      { label: 'Build', Icon: Rocket },
      { label: 'CPU', Icon: Cpu },
      { label: 'Sécurité', Icon: ShieldCheck },
      { label: 'IA Tools', Icon: Wand2 },
      { label: 'Fast', Icon: Zap },
      { label: 'Écran', Icon: Monitor },
    ],
  },
  {
    speed: '76s',
    reverse: true,
    items: [
      { label: '{ }', Icon: Braces },
      { label: 'DEPLOY' },
      { label: 'GitHub', Icon: GitBranch },
      { label: 'App', Icon: Smartphone },
      { label: 'SQL' },
      { label: 'AI', Icon: Sparkles },
      { label: 'Fullstack', Icon: Layers },
      { label: 'Live', Icon: Globe },
    ],
  },
  {
    speed: '64s',
    items: [
      { label: 'APP' },
      { label: '', Icon: Terminal },
      { label: 'GIT' },
      { label: '', Icon: Sparkles },
      { label: 'WEB' },
      { label: '', Icon: Code2 },
      { label: 'IA' },
      { label: '', Icon: Laptop },
    ],
  },
];

const DEFAULT_ENROLL_ROUTE = '/micode/inscription';

const MicodeHeroSection = ({
  enrollHref = DEFAULT_ENROLL_ROUTE,
  programHref = '/micode/programme',
  onProgramClick,
}: MicodeHeroSectionProps) => {
  const isExternalEnroll = /^https?:\/\//i.test(enrollHref);

  return (
    <section className="micode-hero-section" aria-label="Formation MICODE">
      <style>{`
        .micode-hero-section {
          position: relative;
          width: 100%;
          padding-top: 64px;
          overflow: hidden;
          color: #0F172A;
          background:
            radial-gradient(38% 58% at 73% 44%, #FFFFFF 0%, rgba(255,255,255,0.88) 32%, rgba(235,240,249,0.25) 68%, rgba(210,220,238,0) 100%),
            radial-gradient(46% 68% at 24% 50%, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.58) 44%, rgba(220,228,242,0) 78%),
            radial-gradient(75% 42% at 52% -4%, #FFFFFF 0%, rgba(242,245,251,0.55) 48%, rgba(210,219,236,0) 100%),
            linear-gradient(180deg, #DDE3F0 0%, #D3DCEB 52%, #C9D3E5 74%, #D7DFED 84%, #EBF0F7 93%, #FFFFFF 100%);
        }

        .micode-hero-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(88% 82% at 50% 48%, rgba(255,255,255,0) 48%, rgba(25, 36, 76, 0.085) 100%);
          pointer-events: none;
          z-index: 1;
        }

        /* Full-width, full-height subtle scrolling raw icons/symbols (NO badges) */
        .micode-hero-marquee {
          position: absolute;
          inset: 64px 0 0 0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 28px 0 42px;
          overflow: hidden;
          pointer-events: none;
          user-select: none;
          z-index: 1;
          -webkit-mask-image: linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.95) 14%, rgba(0,0,0,0.95) 78%, transparent 100%);
          mask-image: linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.95) 14%, rgba(0,0,0,0.95) 78%, transparent 100%);
        }
        .micode-marquee-track {
          display: flex;
          width: max-content;
          will-change: transform;
          animation: micode-marquee-left var(--marquee-duration, 56s) linear infinite;
        }
        .micode-marquee-track.is-reverse {
          animation-name: micode-marquee-right;
        }
        .micode-marquee-group {
          display: flex;
          align-items: center;
          gap: clamp(44px, 5.2vw, 76px);
          padding-right: clamp(44px, 5.2vw, 76px);
          flex-shrink: 0;
        }
        /* Raw floating elements only — NO pill, NO border, NO background */
        .micode-bg-chip {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 0;
          border: none;
          background: transparent;
          color: rgba(25, 25, 112, 0.11);
          font-size: clamp(13px, 1.25vw, 17px);
          font-weight: 700;
          letter-spacing: 0.1em;
          white-space: nowrap;
        }
        .micode-bg-chip svg {
          width: clamp(22px, 2vw, 28px);
          height: clamp(22px, 2vw, 28px);
          stroke-width: 1.5;
          color: rgba(25, 25, 112, 0.11);
          flex-shrink: 0;
        }
        @keyframes micode-marquee-left {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        @keyframes micode-marquee-right {
          from { transform: translate3d(-50%, 0, 0); }
          to { transform: translate3d(0, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .micode-marquee-track {
            animation: none;
          }
        }

        .micode-hero-beam {
          position: absolute;
          top: -20%;
          left: -12%;
          width: 72%;
          height: 126%;
          background: linear-gradient(
            118deg,
            rgba(255,255,255,0) 0%,
            rgba(255,255,255,0.42) 22%,
            rgba(255,255,255,0.16) 46%,
            rgba(255,255,255,0) 72%
          );
          transform: skewX(-16deg);
          pointer-events: none;
          z-index: 2;
        }

        .micode-hero-spot {
          position: absolute;
          right: 6%;
          top: 12%;
          width: 50%;
          height: 76%;
          border-radius: 50%;
          background: radial-gradient(50% 50% at 50% 46%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.34) 42%, rgba(255,255,255,0) 74%);
          filter: blur(22px);
          pointer-events: none;
          z-index: 2;
        }

        .micode-hero-floor {
          position: absolute;
          left: -12%;
          right: -12%;
          bottom: 0;
          height: 26%;
          background:
            radial-gradient(32% 72% at 69% 46%, rgba(255, 255, 255, 0.58) 0%, rgba(255, 255, 255, 0) 72%),
            radial-gradient(48% 95% at 72% 52%, rgba(138, 152, 184, 0.24) 0%, rgba(255,255,255,0) 74%),
            linear-gradient(180deg,
              rgba(196, 206, 226, 0) 0%,
              rgba(198, 208, 228, 0.52) 28%,
              rgba(226, 232, 244, 0.72) 58%,
              rgba(248, 250, 253, 0.94) 86%,
              #FFFFFF 100%);
          pointer-events: none;
          z-index: 2;
        }

        .micode-hero-inner {
          position: relative;
          z-index: 10;
          max-width: 1280px;
          min-height: min(calc(100svh - 64px), 700px);
          margin: 0 auto;
          padding: 0 clamp(24px, 4.5vw, 56px);
          display: grid;
          grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
          grid-template-areas:
            "copy stage"
            "ctas stage";
          align-content: center;
          align-items: end;
          column-gap: clamp(20px, 3vw, 48px);
        }

        .micode-hero-copy {
          grid-area: copy;
          align-self: end;
          padding-bottom: 24px;
          max-width: 560px;
        }

        .micode-hero-title {
          font-size: clamp(64px, 7.2vw, 96px);
          font-weight: 800;
          line-height: 0.92;
          letter-spacing: -0.048em;
          color: #191970;
          margin: 0;
          display: inline-flex;
          align-items: center;
          cursor: default;
          -webkit-font-smoothing: antialiased;
        }
        /* Pure GPU transform-only animations (ZERO width reflow -> ZERO jitter/vibration) */
        /* Desktop: M stays anchored flush-left, I shifts +0.11em, CODE shifts +0.22em */
        @keyframes micode-i-tilt-desktop {
          0%, 12% {
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
          36%, 64% {
            transform: translate3d(0.11em, 0, 0) rotate(18deg);
          }
          88%, 100% {
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
        }
        @keyframes micode-code-push-desktop {
          0%, 12% {
            transform: translate3d(0, 0, 0);
          }
          36%, 64% {
            transform: translate3d(0.22em, 0, 0);
          }
          88%, 100% {
            transform: translate3d(0, 0, 0);
          }
        }
        /* Mobile (centered): M shifts -0.11em, I rotates in place, CODE shifts +0.11em */
        @keyframes micode-m-push-mobile {
          0%, 12% {
            transform: translate3d(0, 0, 0);
          }
          36%, 64% {
            transform: translate3d(-0.11em, 0, 0);
          }
          88%, 100% {
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes micode-i-tilt-mobile {
          0%, 12% {
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
          36%, 64% {
            transform: translate3d(0, 0, 0) rotate(18deg);
          }
          88%, 100% {
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
        }
        @keyframes micode-code-push-mobile {
          0%, 12% {
            transform: translate3d(0, 0, 0);
          }
          36%, 64% {
            transform: translate3d(0.11em, 0, 0);
          }
          88%, 100% {
            transform: translate3d(0, 0, 0);
          }
        }
        .micode-hero-letter-m,
        .micode-hero-letter-code {
          display: inline-block;
          backface-visibility: hidden;
          transform: translate3d(0, 0, 0);
        }
        .micode-hero-letter-code {
          animation: micode-code-push-desktop 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
        }
        .micode-hero-slash-slot {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 0.28em;
          height: 0.72em;
          margin: 0 0.03em;
          flex-shrink: 0;
        }
        .micode-hero-slash-i {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
          transform-origin: 50% 50%;
          backface-visibility: hidden;
          transform: translate3d(0, 0, 0) rotate(0deg);
          animation: micode-i-tilt-desktop 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
        }
        @media (prefers-reduced-motion: reduce) {
          .micode-hero-letter-m,
          .micode-hero-letter-code,
          .micode-hero-slash-i {
            animation: none;
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
        }

        .micode-hero-lead {
          margin-top: 20px;
          font-size: clamp(20px, 2vw, 26px);
          font-weight: 600;
          line-height: 1.28;
          letter-spacing: -0.025em;
          color: #0F172A;
          max-width: 500px;
        }

        .micode-hero-desc {
          margin-top: 12px;
          font-size: clamp(14.5px, 1.2vw, 16px);
          line-height: 1.65;
          color: #475569;
          max-width: 490px;
        }

        .micode-hero-dates {
          margin-top: 14px;
          font-size: 13px;
          font-weight: 600;
          color: #191970;
          letter-spacing: -0.01em;
        }
        .micode-hero-dates span {
          color: #64748B;
          font-weight: 500;
        }
        .micode-hero-price {
          margin-top: 4px;
          font-size: 13px;
          font-weight: 700;
          color: #0F172A;
          letter-spacing: -0.01em;
        }
        .micode-hero-price span {
          color: #475569;
          font-weight: 500;
        }

        .micode-hero-ctas {
          grid-area: ctas;
          align-self: start;
          padding-bottom: 44px;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: nowrap;
        }

        .micode-btn-primary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 28px;
          border-radius: 999px;
          background: #191970;
          color: #FFFFFF;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          letter-spacing: -0.01em;
          white-space: nowrap;
          border: 1.5px solid transparent;
          cursor: pointer;
          box-shadow: 0 12px 28px rgba(25, 25, 112, 0.22);
          transition: transform 180ms ease, background-color 180ms ease;
        }
        .micode-btn-primary:hover {
          background: #141560;
          transform: translateY(-1px);
        }

        .micode-btn-secondary {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 13px 26px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.9);
          border: 1.5px solid rgba(25, 25, 112, 0.18);
          color: #191970;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          white-space: nowrap;
          cursor: pointer;
          backdrop-filter: blur(8px);
          transition: transform 180ms ease, background-color 180ms ease;
        }
        .micode-btn-secondary:hover {
          background: #FFFFFF;
          transform: translateY(-1px);
        }

        .micode-hero-stage {
          grid-area: stage;
          position: relative;
          height: 100%;
          min-height: 600px;
          display: flex;
          align-items: flex-end;
          justify-content: center;
          padding-bottom: 28px;
        }

        .micode-subject-rig {
          position: relative;
          height: 555px;
          aspect-ratio: 682 / 1024;
        }

        /* 5-layer calibrated studio shadow system */
        .micode-depth-wall {
          position: absolute;
          left: 6%;
          right: -18%;
          top: 16%;
          bottom: 8%;
          background: radial-gradient(48% 52% at 52% 52%, rgba(20, 28, 56, 0.12) 0%, rgba(20, 28, 56, 0.04) 55%, rgba(20, 28, 56, 0) 100%);
          filter: blur(34px);
          pointer-events: none;
          z-index: 1;
        }

        .micode-ground-pool {
          position: absolute;
          left: -6%;
          right: -24%;
          top: 86%;
          height: 17%;
          background: radial-gradient(50% 50% at 44% 52%, rgba(16, 23, 46, 0.24) 0%, rgba(16, 23, 46, 0.11) 46%, rgba(16, 23, 46, 0) 80%);
          filter: blur(14px);
          pointer-events: none;
          z-index: 2;
        }

        .micode-cast {
          position: absolute;
          height: 3.6%;
          border-radius: 999px;
          transform-origin: left center;
          background: linear-gradient(90deg, rgba(14, 20, 40, 0.40) 0%, rgba(16, 23, 46, 0.21) 42%, rgba(18, 25, 48, 0.05) 78%, rgba(18, 25, 48, 0) 100%);
          filter: blur(6px);
          pointer-events: none;
          z-index: 3;
        }
        .micode-cast.c-l1 { left: 7%;  top: 91.5%; width: 35%; transform: rotate(2.5deg) skewX(-36deg); }
        .micode-cast.c-l2 { left: 22%; top: 89.8%; width: 33%; transform: rotate(2.5deg) skewX(-36deg); opacity: 0.78; }
        .micode-cast.c-c1 { left: 30%; top: 96.3%; width: 45%; height: 4.1%; transform: rotate(2.2deg) skewX(-34deg); }
        .micode-cast.c-c2 { left: 63%; top: 98.0%; width: 48%; height: 4.2%; transform: rotate(2.2deg) skewX(-34deg); }
        .micode-cast.c-r1 { left: 70%; top: 88.9%; width: 34%; transform: rotate(2.5deg) skewX(-36deg); opacity: 0.78; }
        .micode-cast.c-r2 { left: 86%; top: 92.0%; width: 38%; transform: rotate(2.5deg) skewX(-36deg); }

        .micode-chair-under {
          position: absolute;
          left: 24%;
          top: 90.0%;
          width: 50%;
          height: 8.6%;
          border-radius: 50%;
          background: radial-gradient(50% 50% at 48% 55%, rgba(10, 15, 32, 0.36) 0%, rgba(12, 17, 34, 0.12) 58%, rgba(12, 17, 34, 0) 85%);
          filter: blur(7px);
          pointer-events: none;
          z-index: 3;
        }

        .micode-penumbra {
          position: absolute;
          border-radius: 999px;
          background: radial-gradient(50% 50% at 50% 50%, rgba(10, 14, 28, 0.56) 0%, rgba(12, 16, 30, 0.22) 56%, rgba(12, 16, 30, 0) 100%);
          filter: blur(3.6px);
          pointer-events: none;
          z-index: 4;
        }
        .micode-penumbra.p-l1 { left: 2.0%;  top: 91.6%; width: 15.0%; height: 2.9%; }
        .micode-penumbra.p-l2 { left: 17.5%; top: 89.3%; width: 15.2%; height: 2.8%; transform: rotate(4deg); }
        .micode-penumbra.p-c1 { left: 26.2%; top: 95.3%; width: 18.8%; height: 3.6%; transform: rotate(-10deg); }
        .micode-penumbra.p-c2 { left: 59.0%; top: 97.6%; width: 18.8%; height: 3.4%; }
        .micode-penumbra.p-r1 { left: 66.2%; top: 88.2%; width: 14.8%; height: 2.7%; }
        .micode-penumbra.p-r2 { left: 82.8%; top: 91.7%; width: 15.2%; height: 2.9%; }

        .micode-ao {
          position: absolute;
          border-radius: 999px;
          background: radial-gradient(50% 50% at 50% 50%, rgba(4, 7, 16, 0.88) 0%, rgba(7, 10, 22, 0.52) 55%, rgba(8, 12, 24, 0) 100%);
          filter: blur(1.2px);
          pointer-events: none;
          z-index: 5;
        }
        .micode-ao.a-l1 { left: 3.2%;  top: 92.25%; width: 10.6%; height: 1.5%; }
        .micode-ao.a-l2 { left: 18.8%; top: 90.0%;  width: 11.4%; height: 1.5%; transform: rotate(4deg); }
        .micode-ao.a-c1 { left: 27.6%; top: 96.3%;  width: 14.0%; height: 1.85%; transform: rotate(-10deg); }
        .micode-ao.a-c2 { left: 60.4%; top: 98.4%;  width: 14.2%; height: 1.85%; }
        .micode-ao.a-r1 { left: 67.2%; top: 89.0%;  width: 11.2%; height: 1.4%; }
        .micode-ao.a-r2 { left: 84.0%; top: 92.4%;  width: 11.4%; height: 1.55%; }
        .micode-ao.a-leg { left: 26.8%; top: 93.4%; width: 4.5%; height: 1.2%; }

        .micode-subject-photo {
          position: relative;
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
          z-index: 6;
        }

        .micode-fade-bottom {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 18px;
          background: linear-gradient(180deg, rgba(255,255,255,0) 0%, #FFFFFF 100%);
          z-index: 8;
          pointer-events: none;
        }

        @media (max-width: 820px) {
          .micode-hero-section {
            padding-top: 64px;
            background:
              radial-gradient(66% 38% at 50% 62%, #FFFFFF 0%, rgba(255,255,255,0.82) 34%, rgba(215,223,238,0) 76%),
              radial-gradient(88% 36% at 50% 14%, rgba(255,255,255,0.92) 0%, rgba(220,228,242,0) 76%),
              linear-gradient(180deg, #DDE3F0 0%, #D3DCEB 64%, #C8D2E4 77%, #E2E8F3 88%, #FFFFFF 100%);
          }
          .micode-hero-beam { display: none; }
          .micode-hero-spot { right: -10%; left: -10%; width: auto; top: 40%; height: 42%; }
          .micode-hero-floor { height: 22%; }

          .micode-hero-inner {
            min-height: auto;
            grid-template-columns: 1fr;
            grid-template-areas:
              "copy"
              "ctas"
              "stage";
            text-align: center;
            padding: 30px 20px 18px;
            gap: 0;
          }

          .micode-hero-copy {
            align-self: auto;
            padding-bottom: 16px;
            max-width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
          }

          .micode-hero-title { font-size: 54px; text-align: center; }
          .micode-hero-letter-m {
            animation: micode-m-push-mobile 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
          }
          .micode-hero-slash-i {
            animation: micode-i-tilt-mobile 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
          }
          .micode-hero-letter-code {
            animation: micode-code-push-mobile 2.6s cubic-bezier(0.37, 0, 0.63, 1) 0.4s 1 both;
          }
          .micode-hero-lead { margin-top: 12px; font-size: 17.5px; text-align: center; }
          .micode-hero-desc { margin-top: 8px; font-size: 13px; line-height: 1.55; text-align: center; max-width: 335px; }
          .micode-hero-dates { margin-top: 10px; font-size: 11.5px; text-align: center; }
          .micode-hero-price { margin-top: 3px; font-size: 11.5px; text-align: center; }

          .micode-hero-stage { min-height: auto; padding: 14px 0 22px; }
          .micode-subject-rig { height: 300px; }

          .micode-cast { filter: blur(4px); }
          .micode-ground-pool { filter: blur(9px); }
          .micode-penumbra { filter: blur(2.6px); }
          .micode-ao { filter: blur(0.9px); }

          .micode-hero-ctas {
            align-self: auto;
            padding-bottom: 10px;
            justify-content: center;
            gap: 10px;
            width: 100%;
            position: relative;
            z-index: 12;
          }
          .micode-btn-primary,
          .micode-btn-secondary {
            flex: 1 1 0;
            max-width: 165px;
            padding: 12px 16px;
            font-size: 13.5px;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .micode-hero-letter-m,
          .micode-hero-letter-code,
          .micode-hero-slash-i {
            animation: none;
            transform: translate3d(0, 0, 0) rotate(0deg);
          }
        }
      `}</style>

      <div className="micode-hero-vignette" aria-hidden="true" />
      <div className="micode-hero-marquee" aria-hidden="true">
        {BACKDROP_ROWS.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className={`micode-marquee-track${row.reverse ? ' is-reverse' : ''}`}
            style={{ ['--marquee-duration' as string]: row.speed }}
          >
            {[0, 1].map((dupIndex) => (
              <div key={dupIndex} className="micode-marquee-group">
                {row.items.map((item, itemIndex) => {
                  const Icon = item.Icon;
                  return (
                    <span key={`${rowIndex}-${dupIndex}-${itemIndex}`} className="micode-bg-chip">
                      {Icon ? <Icon aria-hidden="true" /> : item.label}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="micode-hero-beam" aria-hidden="true" />
      <div className="micode-hero-spot" aria-hidden="true" />
      <div className="micode-hero-floor" aria-hidden="true" />

      <div className="micode-hero-inner">
        <div className="micode-hero-copy">
          <h1 className="micode-hero-title" aria-label="MICODE">
            <span className="micode-hero-letter-m">M</span>
            <span className="micode-hero-slash-slot" aria-hidden="true">
              <span className="micode-hero-slash-i">I</span>
            </span>
            <span className="micode-hero-letter-code">CODE</span>
          </h1>
          <p className="micode-hero-lead">
            Apprends à coder avec l’IA, même avec juste un smartphone.
          </p>
          <p className="micode-hero-desc">
            Comprends vraiment les bases, sur téléphone ou ordinateur. 3 mois de formation pratique en télétravail, suivis de 3 mois de stage chez MIDEESSI.
          </p>
          <p className="micode-hero-dates">
            Inscriptions jusqu’au 31 décembre 2026 (23h59) <span>· Début : mardi 5 janvier 2027</span>
          </p>
          <p className="micode-hero-price">
            45 000 FCFA <span>(15 000 FCFA / mois) · Inscription : 5 000 FCFA</span>
          </p>
        </div>

        <div className="micode-hero-stage">
          <div className="micode-subject-rig">
            <div className="micode-depth-wall" aria-hidden="true" />
            <div className="micode-ground-pool" aria-hidden="true" />
            <div className="micode-cast c-l1" aria-hidden="true" />
            <div className="micode-cast c-l2" aria-hidden="true" />
            <div className="micode-cast c-c1" aria-hidden="true" />
            <div className="micode-cast c-c2" aria-hidden="true" />
            <div className="micode-cast c-r1" aria-hidden="true" />
            <div className="micode-cast c-r2" aria-hidden="true" />
            <div className="micode-chair-under" aria-hidden="true" />
            <div className="micode-penumbra p-l1" aria-hidden="true" />
            <div className="micode-penumbra p-l2" aria-hidden="true" />
            <div className="micode-penumbra p-c1" aria-hidden="true" />
            <div className="micode-penumbra p-c2" aria-hidden="true" />
            <div className="micode-penumbra p-r1" aria-hidden="true" />
            <div className="micode-penumbra p-r2" aria-hidden="true" />
            <div className="micode-ao a-l1" aria-hidden="true" />
            <div className="micode-ao a-l2" aria-hidden="true" />
            <div className="micode-ao a-c1" aria-hidden="true" />
            <div className="micode-ao a-c2" aria-hidden="true" />
            <div className="micode-ao a-r1" aria-hidden="true" />
            <div className="micode-ao a-r2" aria-hidden="true" />
            <div className="micode-ao a-leg" aria-hidden="true" />
            <AppleImage
              eager
              className="micode-subject-photo"
              src="/micode-team.webp"
              alt="Équipe MICODE — smartphone, MacBook et tablette"
              width={682}
              height={1024}
              offsetY={14}
            />
          </div>
        </div>

        <div className="micode-hero-ctas">
          {isExternalEnroll ? (
            <a
              className="micode-btn-primary"
              href={enrollHref}
              target="_blank"
              rel="noopener noreferrer"
            >
              S’inscrire
            </a>
          ) : (
            <Link className="micode-btn-primary" to={enrollHref}>
              S’inscrire
            </Link>
          )}
          {onProgramClick ? (
            <button type="button" className="micode-btn-secondary" onClick={onProgramClick}>
              Programme
            </button>
          ) : (
            <Link className="micode-btn-secondary" to={programHref}>
              Programme
            </Link>
          )}
        </div>
      </div>

      <div className="micode-fade-bottom" aria-hidden="true" />
    </section>
  );
};

export default MicodeHeroSection;
