'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  PanelRightClose,
  PanelRightOpen,
  Rotate3d,
  Video,
} from 'lucide-react';
import workerCamImg from '@/src/assets/images/camera_worker_ppe_1797333170216.jpg';
import { PATENT_STEPS } from '@/lib/patent-data';

interface PatentPresentationOverlayProps {
  currentStep: number;
  freeOrbit: boolean;
  onSelectStep: (idx: number) => void;
  onToggleFreeOrbit: () => void;
}

export default function PatentPresentationOverlay({
  currentStep,
  freeOrbit,
  onSelectStep,
  onToggleFreeOrbit,
}: PatentPresentationOverlayProps) {
  const [cardCollapsed, setCardCollapsed] = useState(false);
  const active = PATENT_STEPS[currentStep] || PATENT_STEPS[0];

  return (
    <>
      {/* Right Side Patent Explanation Card */}
      <div className="relative z-20 flex-1 flex items-center justify-end px-4 lg:px-6 pointer-events-none">
        {cardCollapsed ? (
          <button
            type="button"
            onClick={() => setCardCollapsed(false)}
            className="pointer-events-auto frosted-panel rounded-lg px-3.5 py-2.5 inline-flex items-center gap-2 font-mono text-xs text-deep-slate dark:text-dark-on-surface hover:border-sky-telemetry dark:hover:border-cyan-telemetry transition-colors duration-150"
          >
            <PanelRightOpen className="w-4 h-4 text-sky-telemetry dark:text-cyan-telemetry" />
            <span>Show Step {active.id} Details</span>
          </button>
        ) : (
          <article className="pointer-events-auto frosted-panel rounded-xl p-4 lg:p-5 w-full max-w-sm flex flex-col gap-3.5 max-h-[calc(100vh-170px)] overflow-y-auto">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-light-secondary dark:text-cyan-telemetry tracking-wide">
                {active.badge}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {currentStep + 1} / {PATENT_STEPS.length}
                </span>
                <button
                  type="button"
                  onClick={() => setCardCollapsed(true)}
                  aria-label="Collapse step details"
                  className="p-1 rounded hover:bg-sky-telemetry/10 text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors"
                >
                  <PanelRightClose className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-xl font-bold text-deep-slate dark:text-dark-on-surface leading-tight text-balance">
                {active.title}
              </h2>
              <p className="font-mono text-[11px] font-medium text-light-primary dark:text-dark-primary">
                {active.subtitle}
              </p>
            </div>

            <p className="font-body text-[13px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {active.summary}
            </p>

            {active.bullets && (
              <ul className="flex flex-col gap-1.5">
                {active.bullets.map((b, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 font-body text-xs text-deep-slate dark:text-dark-on-surface"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-verified dark:text-emerald-active shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}

            {active.claims && (
              <div className="flex flex-col gap-1.5">
                {active.claims.map((c, i) => (
                  <div
                    key={i}
                    className="px-2.5 py-1.5 rounded bg-emerald-verified/10 dark:bg-emerald-active/15 border border-emerald-verified/30 dark:border-emerald-active/40 font-body text-xs text-deep-slate dark:text-dark-on-surface"
                  >
                    {c}
                  </div>
                ))}
              </div>
            )}

            {active.showSnapshot && (
              <div className="relative rounded-md overflow-hidden border border-emerald-verified/50 dark:border-emerald-active/50">
                <Image
                  src={workerCamImg}
                  alt="Audit Snapshot Verification Frame"
                  className="w-full h-28 object-cover object-top"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-white/95 dark:bg-hud-glass/95 border border-emerald-verified/40 rounded font-mono text-[10px] text-light-primary dark:text-dark-primary tabular-nums">
                  captures/APD_2026_12_15_1740.jpg
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-sky-telemetry/20 dark:border-cyan-telemetry/25">
              {active.specs.map((sp, i) => (
                <div
                  key={i}
                  className="p-2 rounded bg-light-surface-dim dark:bg-dark-surface-container-lowest border border-sky-telemetry/20 dark:border-cyan-telemetry/25 flex flex-col gap-0.5"
                >
                  <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {sp.label}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-deep-slate dark:text-dark-on-surface tabular-nums break-words">
                    {sp.value}
                  </span>
                </div>
              ))}
            </div>
          </article>
        )}
      </div>

      {/* Bottom Step Navigation Dock */}
      <footer className="relative z-20 flex items-center justify-center px-4 pb-4 pointer-events-none">
        <div className="pointer-events-auto frosted-panel rounded-full px-3 py-1.5 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            disabled={currentStep === 0}
            onClick={() => onSelectStep(Math.max(0, currentStep - 1))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full font-mono text-xs whitespace-nowrap shrink-0 transition-colors duration-150 ${
              currentStep === 0
                ? 'text-light-outline dark:text-dark-outline cursor-not-allowed'
                : 'text-deep-slate dark:text-dark-on-surface hover:bg-sky-telemetry/10 dark:hover:bg-cyan-telemetry/15'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </button>

          <div className="flex items-center gap-1">
            {PATENT_STEPS.map((st, idx) => {
              const isAct = idx === currentStep;
              return (
                <button
                  key={st.id}
                  type="button"
                  aria-label={`Step ${st.id}`}
                  onClick={() => onSelectStep(idx)}
                  className={`h-7 min-w-[28px] px-2 rounded-full font-mono text-xs tabular-nums transition-colors duration-150 ${
                    isAct
                      ? 'bg-light-primary dark:bg-emerald-active text-white dark:text-dark-on-primary font-semibold'
                      : 'bg-light-surface-dim dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-sky-telemetry/15 hover:text-light-secondary dark:hover:text-cyan-telemetry'
                  }`}
                >
                  {st.id}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={currentStep === PATENT_STEPS.length - 1}
            onClick={() => onSelectStep(Math.min(PATENT_STEPS.length - 1, currentStep + 1))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full font-mono text-xs whitespace-nowrap shrink-0 transition-colors duration-150 ${
              currentStep === PATENT_STEPS.length - 1
                ? 'text-light-outline dark:text-dark-outline cursor-not-allowed'
                : 'bg-light-secondary dark:bg-cyan-telemetry text-white dark:text-slate-canvas hover:bg-sky-telemetry'
            }`}
          >
            <span>Next</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <span
            aria-hidden="true"
            className="hidden sm:inline-block h-4 w-px bg-sky-telemetry/25 dark:bg-cyan-telemetry/25 mx-0.5"
          />

          <button
            type="button"
            onClick={onToggleFreeOrbit}
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[11px] whitespace-nowrap shrink-0 transition-colors duration-150 ${
              freeOrbit
                ? 'bg-amber-hold-light dark:bg-amber-hold text-white dark:text-slate-canvas font-semibold'
                : 'bg-light-surface-dim dark:bg-dark-surface-container text-deep-slate dark:text-dark-on-surface hover:border-sky-telemetry'
            }`}
          >
            {freeOrbit ? <Rotate3d className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            <span>{freeOrbit ? 'Orbit: ON' : 'Free Orbit'}</span>
          </button>
        </div>
      </footer>
    </>
  );
}
