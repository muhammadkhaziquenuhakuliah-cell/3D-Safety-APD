'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  Award,
  Box,
  Camera,
  CheckCircle2,
  GitBranch,
  Hourglass,
  ListChecks,
  Lock,
  LockOpen,
  Radio,
  Rotate3d,
  Scale,
  ShieldCheck,
  Terminal,
  Video,
  Volume2,
} from 'lucide-react';
import workerCamImg from '@/src/assets/images/camera_worker_ppe_1797333170216.jpg';
import PpeThreeCanvas from '@/components/PpeThreeCanvas';
import {
  MACHINE_STATE_CONFIG,
  MachineState,
  PATENT_CLAIMS,
  ViewMode,
} from '@/lib/patent-data';

interface TelemetryHudViewProps {
  isDark: boolean;
  currentStep: number;
  freeOrbit: boolean;
  machineState: MachineState;
  viewMode: ViewMode;
  onSelectStep: (idx: number) => void;
  onToggleFreeOrbit: () => void;
  onChangeMachineState: (state: MachineState) => void;
  onChangeViewMode: (mode: ViewMode) => void;
}

const VIEW_MODE_TITLES: Record<ViewMode, string> = {
  ISOMETRIC: '3D ISOMETRIC INVENTION MODEL',
  'X-RAY': 'X-RAY HARDWARE LAYER',
  SCHEMATIC: 'SYSTEM BLOCK SCHEMATIC',
  CLAIMS: 'PATENT CLAIMS INSPECTOR',
};

function playConfirmationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.15);
    });
  } catch {
    // Audio playback skipped
  }
}

export default function TelemetryHudView({
  isDark,
  currentStep,
  freeOrbit,
  machineState,
  viewMode,
  onSelectStep,
  onToggleFreeOrbit,
  onChangeMachineState,
  onChangeViewMode,
}: TelemetryHudViewProps) {
  const [highlightedClaim, setHighlightedClaim] = useState<number>(1);
  const [audioNotice, setAudioNotice] = useState<boolean>(false);

  const stateCfg = MACHINE_STATE_CONFIG[machineState];

  const renderStateIcon = () => {
    switch (stateCfg.icon) {
      case 'lock':
        return <Lock className="w-3.5 h-3.5 text-crimson-relay dark:text-red-400" />;
      case 'hourglass_top':
        return <Hourglass className="w-3.5 h-3.5 text-amber-hold-light dark:text-amber-hold" />;
      case 'sensors':
        return <Radio className="w-3.5 h-3.5 text-sky-telemetry dark:text-cyan-telemetry" />;
      case 'lock_open':
        return <LockOpen className="w-3.5 h-3.5 text-emerald-verified dark:text-emerald-active" />;
    }
  };

  const handlePlayAudio = () => {
    playConfirmationChime();
    setAudioNotice(true);
    setTimeout(() => setAudioNotice(false), 1600);
  };

  return (
    <div className="relative flex-1 w-full overflow-x-hidden flex flex-col justify-between p-3 lg:p-4 gap-3 hud-perspective-grid">
      <div className="pointer-events-none absolute inset-0 hud-radial-glow" aria-hidden="true" />

      <main className="relative z-10 grid grid-cols-1 xl:grid-cols-[330px_1fr_330px] gap-3 items-stretch flex-1">
        {/* LEFT HUD COLUMN (4 Stacked Cards) */}
        <aside className="flex flex-col gap-3">
          {/* Card 1: Patent Title Block */}
          <article className="frosted-emerald rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-start gap-2.5">
              <div className="shrink-0 w-9 h-9 rounded bg-emerald-verified/12 dark:bg-emerald-active/15 border border-emerald-verified/35 dark:border-emerald-active/50 flex items-center justify-center text-emerald-verified dark:text-emerald-active">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="flex flex-col gap-0.5 min-w-0">
                <h2 className="font-headline text-[15px] font-semibold text-deep-slate dark:text-dark-on-surface tracking-tight leading-tight">
                  SMART SAFETY MONITORING PPE
                </h2>
                <p className="font-mono text-[10px] text-light-secondary dark:text-cyan-telemetry leading-snug">
                  INVENTION DISCLOSURE · TEKNIK ELEKTRONIKA, POLITEKNIK GAJAH TUNGGAL, 2026
                </p>
              </div>
            </div>
            <div className="pt-1.5 border-t border-sky-telemetry/20 dark:border-cyan-telemetry/20 flex items-center justify-between font-mono text-[10px] text-light-primary dark:text-dark-primary">
              <span>PATENT DISCLOSURE 2026</span>
              <span>POLITEKNIK GAJAH TUNGGAL</span>
            </div>
          </article>

          {/* Card 2: YOLOv8 Vision Module */}
          <article className="frosted-panel rounded-lg p-3 flex flex-col gap-2">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Video className="w-4 h-4 text-sky-telemetry dark:text-cyan-telemetry" />
                <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                  YOLOv8 Vision Module (800×600)
                </h3>
              </div>
              <span className="font-mono text-[10px] font-semibold text-light-primary dark:text-emerald-active tabular-nums">
                LIVE
              </span>
            </header>

            <div className="relative rounded overflow-hidden border border-sky-telemetry/30 dark:border-cyan-telemetry/40 bg-light-surface-container dark:bg-dark-surface-container-lowest">
              <Image
                src={workerCamImg}
                alt="Industrial worker wearing yellow safety helmet and reflective vest in YOLOv8 optical detection frame"
                className="w-full h-36 object-cover object-top"
                referrerPolicy="no-referrer"
              />
              {/* Bounding Box 1: Safety_Helmet */}
              <div className="absolute top-3 left-[61%] -translate-x-1/2 w-16 h-10 border-2 border-emerald-active rounded-sm pointer-events-none">
                <span className="absolute -top-4 left-0 px-1 bg-light-primary dark:bg-emerald-active text-white dark:text-dark-on-primary font-mono text-[9px] whitespace-nowrap tabular-nums">
                  Safety_Helmet: 0.94
                </span>
              </div>
              {/* Bounding Box 2: Vest */}
              <div className="absolute top-[60px] left-[61%] -translate-x-1/2 w-24 h-14 border-2 border-emerald-active rounded-sm pointer-events-none">
                <span className="absolute -top-4 left-0 px-1 bg-light-primary dark:bg-emerald-active text-white dark:text-dark-on-primary font-mono text-[9px] whitespace-nowrap tabular-nums">
                  Vest: 0.92
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] text-light-secondary dark:text-dark-secondary tabular-nums">
              <span>CONF &gt;= 0.50</span>
              <span>5-FRAME SMOOTHING</span>
            </div>
          </article>

          {/* Card 3: Serial Bridge UART */}
          <article className="frosted-panel rounded-lg p-3 flex flex-col gap-2">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-4 h-4 text-sky-telemetry dark:text-cyan-telemetry" />
                <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                  Serial Bridge (COM3 · 9600 Baud)
                </h3>
              </div>
              <span className="font-mono text-[10px] text-light-secondary dark:text-cyan-telemetry">
                UART
              </span>
            </header>
            <div className="rounded bg-light-surface-dim dark:bg-dark-surface-container-lowest border border-sky-telemetry/25 dark:border-cyan-telemetry/25 p-2 flex flex-col gap-1 font-mono text-[11px] tabular-nums">
              <div className="flex items-center gap-1.5 text-light-secondary dark:text-cyan-telemetry">
                <span className="text-light-on-surface-variant dark:text-dark-outline">&gt;</span>
                <span>{stateCfg.rxLine}</span>
              </div>
              <div className="flex items-center gap-1.5 text-light-primary dark:text-emerald-active">
                <span className="text-light-on-surface-variant dark:text-dark-outline">&gt;</span>
                <span>{stateCfg.txLine}</span>
              </div>
            </div>
          </article>

          {/* Card 4: 3-Point Verification Indicators */}
          <article className="frosted-emerald rounded-lg p-3 flex flex-col gap-2 flex-1 justify-between">
            <header className="flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 text-emerald-verified dark:text-emerald-active" />
              <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                3-Point Verification Indicators
              </h3>
            </header>
            <ul className="flex flex-col gap-1.5">
              <li className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-emerald-verified/10 dark:bg-emerald-active/10 border border-emerald-verified/30 dark:border-emerald-active/35">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-verified dark:text-emerald-active shrink-0" />
                <span className="font-mono text-[10px] text-deep-slate dark:text-dark-on-surface">
                  1. Safety Helmet: {machineState === 'IDLE' ? 'SCANNING' : 'VERIFIED'} (YOLOv8)
                </span>
              </li>
              <li className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-emerald-verified/10 dark:bg-emerald-active/10 border border-emerald-verified/30 dark:border-emerald-active/35">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-verified dark:text-emerald-active shrink-0" />
                <span className="font-mono text-[10px] text-deep-slate dark:text-dark-on-surface">
                  2. Safety Vest: {machineState === 'IDLE' ? 'SCANNING' : 'VERIFIED'} (YOLOv8)
                </span>
              </li>
              <li className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-emerald-verified/10 dark:bg-emerald-active/10 border border-emerald-verified/30 dark:border-emerald-active/35">
                <CheckCircle2
                  className={`w-3.5 h-3.5 shrink-0 ${
                    stateCfg.matActive
                      ? 'text-emerald-verified dark:text-emerald-active'
                      : 'text-amber-hold-light dark:text-amber-hold'
                  }`}
                />
                <span className="font-mono text-[10px] text-deep-slate dark:text-dark-on-surface">
                  3. Safety Shoes: {stateCfg.matActive ? 'VERIFIED' : 'WAIT'} (Pin 3 INPUT_PULLUP)
                </span>
              </li>
            </ul>
          </article>
        </aside>

        {/* CENTER LIVE 3D WEBGL CAD VIEWPORT */}
        <section className="relative flex flex-col justify-between rounded-xl frosted-panel overflow-hidden p-3 min-h-[540px]">
          {/* Top Viewport Telemetry Header */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-sky-telemetry/30 dark:border-cyan-telemetry/35">
              <Box className="w-3.5 h-3.5 text-sky-telemetry dark:text-cyan-telemetry" />
              <span className="font-mono text-[10px] font-semibold text-light-secondary dark:text-cyan-telemetry">
                {VIEW_MODE_TITLES[viewMode]}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleFreeOrbit}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-mono text-[10px] transition-colors ${
                  freeOrbit
                    ? 'bg-amber-hold-light dark:bg-amber-hold text-white dark:text-slate-canvas font-semibold'
                    : 'bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-sky-telemetry/30 dark:border-cyan-telemetry/35 text-deep-slate dark:text-dark-on-surface'
                }`}
              >
                <Rotate3d className="w-3.5 h-3.5" />
                <span>{freeOrbit ? 'Orbit: ON' : 'Orbit'}</span>
              </button>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-emerald-verified/35 dark:border-emerald-active/45">
                {renderStateIcon()}
                <span className="font-mono text-[10px] font-semibold text-light-primary dark:text-dark-primary">
                  {stateCfg.gateStatus}
                </span>
              </div>
            </div>
          </div>

          {/* Center Live WebGL Canvas + Mode Overlays */}
          <div className="relative flex-1 my-2 rounded-lg overflow-hidden border border-sky-telemetry/20 dark:border-cyan-telemetry/25">
            <PpeThreeCanvas
              currentStep={currentStep}
              freeOrbit={freeOrbit}
              isDark={isDark}
              machineState={machineState}
              viewMode={viewMode}
              showHotspots={viewMode === 'ISOMETRIC'}
              onSelectStep={onSelectStep}
              onUserOrbitStart={() => {
                if (!freeOrbit) onToggleFreeOrbit();
              }}
            />

            {/* X-RAY Mode Overlay */}
            {viewMode === 'X-RAY' && (
              <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-sky-telemetry dark:border-cyan-telemetry font-mono text-[10px] text-light-secondary dark:text-cyan-telemetry">
                    OPTICAL CONE: 800×600 · 5-FRAME BUFFER
                  </span>
                  <span className="px-2.5 py-1 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-emerald-verified dark:border-emerald-active font-mono text-[10px] text-light-primary dark:text-dark-primary">
                    PIN 8: ACTIVE-LOW (0V)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-2.5 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-sky-telemetry/50 dark:border-cyan-telemetry/50">
                    <p className="font-mono text-[10px] font-semibold text-light-secondary dark:text-cyan-telemetry">
                      INPUT_PULLUP (PIN 3)
                    </p>
                    <p className="font-body text-[11px] text-deep-slate dark:text-dark-on-surface">
                      Tactile mat closes to GND (S_ON) on worker step
                    </p>
                  </div>
                  <div className="p-2.5 rounded bg-white/95 dark:bg-dark-surface-container-lowest/90 border border-emerald-verified/50 dark:border-emerald-active/50">
                    <p className="font-mono text-[10px] font-semibold text-light-primary dark:text-dark-primary">
                      2-CH RELAY INTERLOCK
                    </p>
                    <p className="font-body text-[11px] text-deep-slate dark:text-dark-on-surface">
                      CH1 Green Gate (13s) · CH2 Red Indicator (OFF)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SCHEMATIC Mode Overlay */}
            {viewMode === 'SCHEMATIC' && (
              <div className="absolute inset-0 z-20 flex flex-col justify-center gap-3 p-5 bg-white/92 dark:bg-dark-surface-container-lowest/92">
                <p className="font-headline text-sm font-bold text-light-secondary dark:text-cyan-telemetry text-center">
                  HYBRID VISION-TACTILE HARDWARE SCHEMATIC
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
                  <div className="p-3 rounded border border-emerald-verified/50 dark:border-emerald-active/60 bg-light-surface-dim dark:bg-hud-glass flex flex-col gap-1">
                    <span className="font-mono text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                      1. YOLOv8 VISION
                    </span>
                    <span className="font-body text-xs text-deep-slate dark:text-dark-on-surface-variant">
                      Helmet &amp; Vest Conf &gt;= 0.50
                    </span>
                  </div>
                  <div className="p-3 rounded border border-sky-telemetry/50 dark:border-cyan-telemetry/60 bg-light-surface-dim dark:bg-hud-glass flex flex-col gap-1">
                    <span className="font-mono text-[11px] font-semibold text-light-secondary dark:text-cyan-telemetry">
                      2. PYSERIAL BRIDGE
                    </span>
                    <span className="font-body text-xs text-deep-slate dark:text-dark-on-surface-variant">
                      COM3 · 9600 Baud UART
                    </span>
                  </div>
                  <div className="p-3 rounded border border-emerald-verified/50 dark:border-emerald-active/60 bg-light-surface-dim dark:bg-hud-glass flex flex-col gap-1">
                    <span className="font-mono text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                      3. ARDUINO UNO
                    </span>
                    <span className="font-body text-xs text-deep-slate dark:text-dark-on-surface-variant">
                      Pin 3 Shoe Latch + Pin 8 Relay
                    </span>
                  </div>
                </div>
                <div className="p-2.5 rounded border border-amber-hold-light/50 dark:border-amber-hold/50 bg-amber-hold-light/10 dark:bg-amber-hold/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-light-tertiary dark:text-dark-tertiary">
                    DETERMINISTIC FAIL-SAFE
                  </span>
                  <span className="font-mono text-[11px] text-deep-slate dark:text-dark-on-surface tabular-nums">
                    5-Frame Miss Limit · 10s Hold · 13s Green Auto-Reset
                  </span>
                </div>
              </div>
            )}

            {/* CLAIMS Mode Overlay */}
            {viewMode === 'CLAIMS' && (
              <div className="absolute inset-0 z-20 flex flex-col justify-center gap-2.5 p-5 bg-white/92 dark:bg-dark-surface-container-lowest/92 overflow-y-auto">
                <p className="font-headline text-sm font-bold text-light-primary dark:text-dark-primary">
                  PATENT CLAIMS SPECIFICATION (2026)
                </p>
                {PATENT_CLAIMS.map((claim) => {
                  const isMatched = highlightedClaim === claim.id;
                  return (
                    <div
                      key={claim.id}
                      className={`p-3 rounded border bg-light-surface-dim dark:bg-hud-glass flex flex-col gap-1 transition-colors ${
                        isMatched
                          ? 'border-emerald-verified dark:border-emerald-active'
                          : 'border-sky-telemetry/40 dark:border-cyan-telemetry/50'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-light-secondary dark:text-cyan-telemetry">
                        {claim.fullTitle}
                      </span>
                      <span className="font-body text-xs text-deep-slate dark:text-dark-on-surface leading-relaxed">
                        {claim.description}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom Floating Control Bar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/95 dark:bg-dark-surface-container-lowest/95 border border-sky-telemetry/30 dark:border-cyan-telemetry/35">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                3D INVENTION VIEW:
              </span>
              {(['ISOMETRIC', 'X-RAY', 'SCHEMATIC', 'CLAIMS'] as ViewMode[]).map((mode) => {
                const isAct = viewMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeViewMode(mode)}
                    className={`px-2.5 py-1 rounded font-mono text-[10px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      isAct
                        ? 'bg-emerald-verified/15 dark:bg-emerald-active/20 border border-emerald-verified dark:border-emerald-active text-light-primary dark:text-dark-primary'
                        : 'bg-light-surface-dim dark:bg-dark-surface-container border border-sky-telemetry/25 dark:border-cyan-telemetry/30 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-sky-telemetry dark:hover:border-cyan-telemetry'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] text-light-primary dark:text-emerald-active tabular-nums">
              <span className="w-2 h-2 rounded-full bg-emerald-verified dark:bg-emerald-active" aria-hidden="true" />
              <span>WebGL 60 FPS</span>
            </div>
          </div>
        </section>

        {/* RIGHT HUD COLUMN (4 Stacked Cards) */}
        <aside className="flex flex-col gap-3">
          {/* Card 1: Patent Novelty Banner */}
          <article className="bg-emerald-verified/10 dark:bg-emerald-active/15 border border-emerald-verified dark:border-emerald-active rounded-lg p-3 flex items-center gap-2.5">
            <Award className="w-5 h-5 text-emerald-verified dark:text-emerald-active shrink-0" />
            <p className="font-headline text-xs font-semibold text-light-primary dark:text-dark-primary tracking-wide">
              PATENT NOVELTY: HYBRID VISION + HARDWARE INTERLOCK
            </p>
          </article>

          {/* Card 2: 4-Stage Deterministic State Machine */}
          <article className="frosted-panel rounded-lg p-3 flex flex-col gap-2">
            <header className="flex items-center gap-1.5">
              <GitBranch className="w-4 h-4 text-sky-telemetry dark:text-cyan-telemetry" />
              <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                4-Stage Deterministic State Machine
              </h3>
            </header>
            <div className="grid grid-cols-2 gap-1.5 items-stretch">
              {(['IDLE', 'HOLD', 'CAPTURED', 'GREEN'] as MachineState[]).map((stKey) => {
                const isAct = machineState === stKey;
                const info = MACHINE_STATE_CONFIG[stKey];
                const toneClasses: Record<MachineState, string> = {
                  IDLE: 'bg-crimson-relay/10 dark:bg-dark-surface-container-lowest border-crimson-relay/40 dark:border-cyan-telemetry/30 text-light-error dark:text-dark-on-surface-variant',
                  HOLD: 'bg-amber-hold-light/10 dark:bg-amber-hold/15 border-amber-hold-light/50 dark:border-amber-hold/60 text-light-tertiary dark:text-dark-tertiary',
                  CAPTURED:
                    'bg-sky-telemetry/10 dark:bg-cyan-telemetry/15 border-sky-telemetry/40 dark:border-cyan-telemetry/50 text-light-secondary dark:text-dark-secondary',
                  GREEN:
                    'bg-emerald-verified/15 dark:bg-emerald-active/20 border-emerald-verified dark:border-emerald-active text-light-primary dark:text-dark-primary',
                };
                return (
                  <button
                    key={stKey}
                    type="button"
                    onClick={() => onChangeMachineState(stKey)}
                    className={`text-left flex flex-col justify-center px-2.5 py-2 rounded border transition-colors duration-150 ${
                      toneClasses[stKey]
                    } ${
                      isAct
                        ? 'border-2 ring-1 ring-sky-telemetry dark:ring-cyan-telemetry'
                        : 'hover:opacity-90'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-semibold tabular-nums">
                      {info.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </article>

          {/* Card 3: Core Patent Claims Summary */}
          <article className="frosted-panel rounded-lg p-3 flex flex-col gap-2">
            <header className="flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-verified dark:text-emerald-active" />
              <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                Core Patent Claims Summary
              </h3>
            </header>
            <div className="flex flex-col gap-1.5">
              {PATENT_CLAIMS.map((claim) => (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => {
                    setHighlightedClaim(claim.id);
                    onChangeViewMode('CLAIMS');
                  }}
                  className="text-left flex items-start gap-2 px-2.5 py-1.5 rounded bg-light-surface-dim dark:bg-dark-surface-container-lowest border border-sky-telemetry/20 dark:border-cyan-telemetry/20 hover:border-sky-telemetry dark:hover:border-cyan-telemetry transition-colors duration-150"
                >
                  <span className="font-mono text-[10px] font-semibold text-light-primary dark:text-emerald-active shrink-0">
                    [0{claim.id}]
                  </span>
                  <span className="font-body text-[11px] text-deep-slate dark:text-dark-on-surface">
                    {claim.shortTitle}
                  </span>
                </button>
              ))}
            </div>
          </article>

          {/* Card 4: Automated Audit Log */}
          <article className="frosted-panel rounded-lg p-3 flex flex-col gap-2 flex-1 justify-between">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Camera className="w-4 h-4 text-sky-telemetry dark:text-cyan-telemetry" />
                <h3 className="font-headline text-[13px] font-semibold text-deep-slate dark:text-dark-on-surface">
                  Automated Audit Log
                </h3>
              </div>
              <span className="font-mono text-[10px] font-semibold text-light-primary dark:text-emerald-active">
                SAVED
              </span>
            </header>

            <div className="flex flex-col gap-2 flex-1 justify-center">
              <div className="relative rounded overflow-hidden border border-emerald-verified/50 dark:border-emerald-active/50 bg-light-surface-dim dark:bg-dark-surface-container-lowest">
                <Image
                  src={workerCamImg}
                  alt="Captured verification evidence frame"
                  className="w-full h-24 object-cover object-top"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-white/95 dark:bg-hud-glass/95 border border-emerald-verified/40 rounded font-mono text-[10px] text-light-primary dark:text-dark-primary tabular-nums">
                  VERIFIED · 17:40:02
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-mono text-[10px] text-light-secondary dark:text-cyan-telemetry break-all tabular-nums">
                  captures/APD_2026_12_15_1740.jpg
                </p>
                <button
                  type="button"
                  onClick={handlePlayAudio}
                  className="inline-flex items-center gap-1.5 text-left text-light-primary dark:text-dark-primary hover:underline"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="font-mono text-[10px] tabular-nums">
                    {audioNotice ? 'Playing confirmation chime...' : 'apd_sudah_lengkap.mp3 [2x]'}
                  </span>
                </button>
              </div>
            </div>
          </article>
        </aside>
      </main>

      {/* Bottom Patent Showcase Footer */}
      <footer className="relative z-10 flex items-center justify-center pt-1.5 border-t border-sky-telemetry/20 dark:border-cyan-telemetry/20">
        <p className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant text-center tracking-wider">
          YOLOv8 · ARDUINO UNO · PYSERIAL · TEKNIK ELEKTRONIKA POLITEKNIK GAJAH TUNGGAL © 2026
        </p>
      </footer>
    </div>
  );
}
