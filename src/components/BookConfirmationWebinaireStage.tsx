import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';

const WEBINAIRE_INSCRIPTION_URL = 'https://essor.bj/apprends-a-creer-et-publier-un-site-web-sur-mobi';

interface CodeToken {
  txt: string;
  cls: string;
}

const CODE_TOKENS: CodeToken[] = [
  { txt: '<section ', cls: 'text-sky-400' },
  { txt: 'id', cls: 'text-violet-400' },
  { txt: '="hero">\n', cls: 'text-emerald-400' },
  { txt: '  <h1>', cls: 'text-sky-400' },
  { txt: 'Mon Business', cls: 'text-white font-semibold' },
  { txt: '</h1>\n', cls: 'text-sky-400' },
  { txt: '  <p>', cls: 'text-sky-400' },
  { txt: '100% mobile', cls: 'text-slate-200' },
  { txt: '</p>\n', cls: 'text-sky-400' },
  { txt: '  <a ', cls: 'text-sky-400' },
  { txt: 'href', cls: 'text-violet-400' },
  { txt: '="#go">', cls: 'text-emerald-400' },
  { txt: 'Commander', cls: 'text-amber-300 font-semibold' },
  { txt: '</a>\n', cls: 'text-sky-400' },
  { txt: '</section>\n\n', cls: 'text-sky-400' },
  { txt: '.hero', cls: 'text-amber-400' },
  { txt: ' {\n  bg: ', cls: 'text-slate-300' },
  { txt: '#191970', cls: 'text-emerald-400' },
  { txt: ';\n  btn: ', cls: 'text-slate-300' },
  { txt: '#FFD700', cls: 'text-amber-300' },
  { txt: ';\n}', cls: 'text-slate-300' },
];

interface BookConfirmationWebinaireStageProps {
  onBackToPdfs: () => void;
  visible: boolean;
}

type PhoneDemoPhase = 'typing' | 'pressing' | 'site';

export function BookConfirmationWebinaireStage({
  onBackToPdfs,
  visible,
}: BookConfirmationWebinaireStageProps) {
  const flatChars = useMemo(() => {
    const out: { ch: string; cls: string }[] = [];
    for (const tok of CODE_TOKENS) {
      for (const ch of tok.txt) {
        out.push({ ch, cls: tok.cls });
      }
    }
    return out;
  }, []);

  const [typedCount, setTypedCount] = useState(0);
  const [phonePhase, setPhonePhase] = useState<PhoneDemoPhase>('typing');
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(mq.matches);
      if (mq.matches) {
        setTypedCount(flatChars.length);
        setPhonePhase('site');
      }
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [flatChars.length]);

  useEffect(() => {
    if (!visible || reducedMotion) return;

    let cancelled = false;
    let typeInterval: number | undefined;
    let pressTimer: number | undefined;
    let siteTimer: number | undefined;
    let restartTimer: number | undefined;

    const runCycle = () => {
      if (cancelled) return;
      setPhonePhase('typing');
      setTypedCount(0);
      let idx = 0;

      typeInterval = window.setInterval(() => {
        if (cancelled) return;
        idx += 1;
        setTypedCount(idx);
        if (idx >= flatChars.length) {
          window.clearInterval(typeInterval);
          pressTimer = window.setTimeout(() => {
            if (cancelled) return;
            setPhonePhase('pressing');
            siteTimer = window.setTimeout(() => {
              if (cancelled) return;
              setPhonePhase('site');
              restartTimer = window.setTimeout(() => {
                if (!cancelled) runCycle();
              }, 3800);
            }, 380);
          }, 360);
        }
      }, 28);
    };

    const startDelay = window.setTimeout(runCycle, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(startDelay);
      if (typeInterval) window.clearInterval(typeInterval);
      if (pressTimer) window.clearTimeout(pressTimer);
      if (siteTimer) window.clearTimeout(siteTimer);
      if (restartTimer) window.clearTimeout(restartTimer);
    };
  }, [visible, reducedMotion, flatChars.length]);

  const renderedRuns = useMemo(() => {
    const slice = flatChars.slice(0, typedCount);
    const runs: { cls: string; text: string }[] = [];
    for (const item of slice) {
      const last = runs[runs.length - 1];
      if (last && last.cls === item.cls) {
        last.text += item.ch;
      } else {
        runs.push({ cls: item.cls, text: item.ch });
      }
    }
    return runs;
  }, [flatChars, typedCount]);

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col bg-white text-[#0F172A] overflow-hidden">
      <style>{`
        @keyframes bkCaretBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
        .bk-caret {
          display: inline-block;
          width: 1.5px;
          height: 9px;
          background: #FFD700;
          vertical-align: -1px;
          margin-left: 1px;
          animation: bkCaretBlink 0.75s infinite;
        }
        .bk-reveal {
          transition: opacity 620ms cubic-bezier(0.22, 1, 0.36, 1), transform 620ms cubic-bezier(0.22, 1, 0.36, 1);
        }
      `}</style>

      {/* Top navigation bar inside Écran 2 */}
      <div className="mx-auto w-full max-w-[680px] px-5 pt-4 pb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToPdfs}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#191970] hover:opacity-75 transition-opacity cursor-pointer"
        >
          <ArrowLeft size={15} />
          Mes PDFs
        </button>
        <span className="text-xs sm:text-sm font-bold text-[#64748B]">Sam. 26 déc. · 15h00 · En ligne</span>
      </div>

      {/* Main content */}
      <div className="mx-auto w-full max-w-[640px] px-5 pt-2 text-center relative z-20">
        <p
          className="bk-reveal text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.08em] text-[#B45309]"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(12px)',
            transitionDelay: '60ms',
          }}
        >
          Webinaire 1 MICODE · 5 000 FCFA
        </p>

        <h2
          className="bk-reveal mt-1.5 text-[26px] sm:text-[34px] font-extrabold leading-[1.12] tracking-[-0.02em] text-[#191970]"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(14px)',
            transitionDelay: '130ms',
          }}
        >
          Créer un site web entièrement sur mobile
        </h2>

        <p
          className="bk-reveal mx-auto mt-2.5 max-w-[460px] text-sm sm:text-[15px] leading-relaxed text-[#475569]"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(14px)',
            transitionDelay: '210ms',
          }}
        >
          Regarde ton smartphone transformer quelques lignes de code en un vrai site publié en direct.
        </p>

        {/* CTA S'inscrire right under description BEFORE the mockup */}
        <div
          className="bk-reveal mt-5"
          style={{
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(14px)',
            transitionDelay: '290ms',
          }}
        >
          <a
            href={WEBINAIRE_INSCRIPTION_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-w-[210px] items-center justify-center rounded-full bg-[#191970] px-8 py-3.5 text-sm sm:text-[15px] font-extrabold text-[#FFD700] shadow-[0_14px_30px_rgba(25,25,112,0.24)] transition-transform duration-200 hover:scale-[1.02] hover:bg-[#141560]"
          >
            S&apos;inscrire
          </a>
        </div>
      </div>

      {/* 3D Frosted Hand Showcase lifted prominently right below CTA */}
      <div
        className="bk-reveal relative mt-4 sm:mt-5 flex-1 flex flex-col items-center justify-start pt-3 sm:pt-5 overflow-hidden"
        style={{
          opacity: visible ? 1 : 0,
          transform: visible ? 'translateY(0)' : 'translateY(22px)',
          transitionDelay: '370ms',
        }}
      >
        {/* Curved Bleu Nuit MIDEESSI horizon behind hand */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-14%] bottom-0"
          style={{
            top: '22%',
            borderTopLeftRadius: '100%',
            borderTopRightRadius: '100%',
            background: 'radial-gradient(75% 100% at 50% 0%, #1D2878 0%, #0F174A 58%, #050816 100%)',
            borderTop: '1px solid rgba(165, 180, 252, 0.22)',
            boxShadow: '0 -18px 54px rgba(25, 25, 112, 0.16)',
          }}
        />

        {/* Soft glow behind glass hand */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            top: '12%',
            width: 'min(360px, 84vw)',
            height: '220px',
            filter: 'blur(38px)',
            background:
              'radial-gradient(circle, rgba(129, 140, 248, 0.45) 0%, rgba(255, 215, 0, 0.16) 50%, transparent 74%)',
          }}
        />

        {/* Exact 813/922 homepage 3D frosted hand + titanium phone rig */}
        <div
          className="relative z-10 shrink-0 w-[332px] sm:w-[408px] mt-1 mb-[-8px]"
          style={{
            aspectRatio: '813 / 922',
            filter: 'drop-shadow(0 20px 34px rgba(5, 8, 22, 0.45))',
          }}
        >
          <img
            src="/essor-hand-only.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain z-10"
          />

          {/* Interactive animated screen inside phone */}
          <div
            className="absolute overflow-hidden z-20 flex flex-col"
            style={{
              left: '28.78%',
              top: '3.15%',
              width: '36.04%',
              height: '68.76%',
              borderRadius: '18px',
              backgroundColor: '#070C17',
            }}
          >
            {/* Dynamic Island */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 flex items-center justify-end px-1.5"
              style={{
                top: '5px',
                width: '31%',
                height: '9px',
                borderRadius: '999px',
                backgroundColor: '#030408',
                boxShadow: 'inset 0 0 0 0.5px rgba(255, 255, 255, 0.16)',
              }}
            >
              <span
                style={{
                  width: '4px',
                  height: '4px',
                  borderRadius: '999px',
                  background: 'radial-gradient(circle at 35% 35%, #3B82F6 0%, #0B1538 65%, #030408 100%)',
                }}
              />
            </div>

            {/* Dual View: Typing Code -> Live Website */}
            <div className="relative flex-1 pt-5 px-1.5 pb-1.5 overflow-hidden">
              {/* View 1: Typing Code IDE */}
              <div
                className="absolute inset-x-1.5 top-5 bottom-1.5 flex flex-col transition-all duration-500 ease-out"
                style={{
                  opacity: phonePhase === 'site' ? 0 : 1,
                  transform: phonePhase === 'site' ? 'scale(0.95)' : 'scale(1)',
                  filter: phonePhase === 'site' ? 'blur(4px)' : 'blur(0px)',
                  pointerEvents: 'none',
                }}
              >
                <div className="flex items-center gap-1 rounded bg-[#131D33] px-1 py-0.5 mb-1 border border-white/5">
                  <span className="rounded bg-[#1E293B] px-1 py-0.5 text-[6px] sm:text-[7px] font-bold text-[#FFD700]">
                    index.html
                  </span>
                  <span className="text-[6px] sm:text-[7px] text-slate-400">css</span>
                  <span
                    className={`ml-auto rounded px-1 py-0.5 text-[6px] sm:text-[6.5px] font-extrabold transition-transform duration-150 ${
                      phonePhase === 'pressing'
                        ? 'scale-90 bg-[#FFD700] text-[#191970]'
                        : 'bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {phonePhase === 'pressing' ? '✓ Publié' : '▶ Lancer'}
                  </span>
                </div>

                <div className="flex-1 overflow-hidden rounded-md border border-white/10 bg-[#050811] p-1.5 text-left font-mono text-[6px] sm:text-[7px] leading-[1.55] text-slate-200">
                  <pre className="m-0 whitespace-pre-wrap break-words font-mono">
                    {renderedRuns.map((run, i) => (
                      <span key={i} className={run.cls}>
                        {run.text}
                      </span>
                    ))}
                    <span className="bk-caret" />
                  </pre>
                </div>

                <div className="mt-1 flex items-center justify-between rounded bg-[#11192B] px-1.5 py-0.5 text-[6px] text-slate-400">
                  <span>{phonePhase === 'pressing' ? 'Déploiement...' : 'Frappe live'}</span>
                  <span className="font-bold text-emerald-400">IDE</span>
                </div>
              </div>

              {/* View 2: Live Mobile Website */}
              <div
                className="absolute inset-x-1.5 top-5 bottom-1.5 flex flex-col transition-all duration-500 ease-out"
                style={{
                  opacity: phonePhase === 'site' ? 1 : 0,
                  transform: phonePhase === 'site' ? 'scale(1)' : 'scale(1.03)',
                  filter: phonePhase === 'site' ? 'blur(0px)' : 'blur(4px)',
                  pointerEvents: 'none',
                }}
              >
                <div className="flex-1 flex flex-col overflow-hidden rounded-lg border border-white/15 bg-white text-left shadow-inner">
                  <div className="flex items-center gap-1 border-b border-slate-200 bg-slate-100 px-1.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span className="truncate text-[6px] sm:text-[7px] font-bold text-slate-700">
                      mon-site.bj
                    </span>
                    <span className="ml-auto text-[5.5px] sm:text-[6.5px] font-extrabold text-emerald-700">
                      LIVE
                    </span>
                  </div>

                  <div className="flex flex-col items-center justify-center bg-gradient-to-br from-[#191970] via-[#212182] to-[#11114D] px-2 py-3 sm:py-4 text-center text-white">
                    <strong className="text-[9.5px] sm:text-[11px] font-extrabold leading-tight text-white">
                      Mon Business
                    </strong>
                    <span className="mt-0.5 text-[6px] sm:text-[7px] text-white/80">
                      Codé et publié sur mobile
                    </span>
                    <span className="mt-2 inline-block rounded-full bg-[#FFD700] px-2.5 py-0.5 text-[6.5px] sm:text-[7.5px] font-extrabold text-[#191970]">
                      Commander →
                    </span>
                  </div>

                  <div className="grid flex-1 grid-cols-2 gap-1 bg-slate-50 p-1.5">
                    <div className="rounded border border-slate-200 bg-white p-1.5">
                      <div className="text-[6.5px] sm:text-[7.5px] font-extrabold text-[#191970]">Rapide</div>
                      <div className="text-[5.5px] sm:text-[6.5px] text-slate-500">100% mobile</div>
                    </div>
                    <div className="rounded border border-slate-200 bg-white p-1.5">
                      <div className="text-[6.5px] sm:text-[7.5px] font-extrabold text-[#191970]">En ligne</div>
                      <div className="text-[5.5px] sm:text-[6.5px] text-slate-500">Lien actif</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <img
            src="/essor-phone-solo.webp"
            alt="Aperçu d'un site web codé et publié sur smartphone Android"
            className="pointer-events-none absolute inset-0 h-full w-full object-contain z-30"
          />
          <img
            src="/essor-hand-frosted.webp"
            alt=""
            aria-hidden="true"
            className="pointer-events-none relative h-full w-full object-contain z-40"
          />
        </div>
      </div>
    </div>
  );
}
