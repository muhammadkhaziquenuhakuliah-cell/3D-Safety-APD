'use client';

import { useEffect, useState } from 'react';
import {
  Layers,
  Moon,
  Presentation,
  Rotate3d,
  ShieldCheck,
  Sun,
  Video,
} from 'lucide-react';
import PpeThreeCanvas from '@/components/PpeThreeCanvas';
import PatentPresentationOverlay from '@/components/PatentPresentationOverlay';
import TelemetryHudView from '@/components/TelemetryHudView';
import {
  AppMode,
  MachineState,
  PATENT_STEPS,
  ViewMode,
} from '@/lib/patent-data';

export default function PatentShowcaseApp() {
  const [appMode, setAppMode] = useState<AppMode>('presentation');
  const [isDark, setIsDark] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [freeOrbit, setFreeOrbit] = useState<boolean>(false);
  const [machineState, setMachineState] = useState<MachineState>('GREEN');
  const [viewMode, setViewMode] = useState<ViewMode>('ISOMETRIC');

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // ArrowLeft / ArrowRight navigation for 7-step presentation
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'ArrowRight') {
        setFreeOrbit(false);
        setCurrentStep((s) => {
          const next = Math.min(PATENT_STEPS.length - 1, s + 1);
          setMachineState(PATENT_STEPS[next].machineState);
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setFreeOrbit(false);
        setCurrentStep((s) => {
          const prev = Math.max(0, s - 1);
          setMachineState(PATENT_STEPS[prev].machineState);
          return prev;
        });
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectStep = (idx: number) => {
    setFreeOrbit(false);
    setCurrentStep(idx);
    setMachineState(PATENT_STEPS[idx].machineState);
  };

  const handleToggleMode = (mode: AppMode) => {
    setAppMode(mode);
    if (mode === 'hud') {
      // HUD defaults nicely to Overview step 0
      setFreeOrbit(false);
      setCurrentStep(0);
    }
  };

  if (appMode === 'hud') {
    return (
      <div className="relative min-h-screen w-full flex flex-col bg-alabaster-canvas dark:bg-slate-canvas">
        {/* Top Mode & Theme Switcher Bar */}
        <header className="relative z-30 flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 border-b border-sky-telemetry/20 dark:border-cyan-telemetry/20 bg-white/95 dark:bg-hud-glass/95">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-verified dark:text-emerald-active shrink-0" />
            <span className="font-headline text-sm font-bold text-deep-slate dark:text-dark-on-surface whitespace-nowrap">
              SMART SAFETY MONITORING PPE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 rounded-lg bg-light-surface-dim dark:bg-dark-surface-container border border-sky-telemetry/20 dark:border-cyan-telemetry/25">
              <button
                type="button"
                onClick={() => handleToggleMode('presentation')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-mono text-[11px] whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-deep-slate dark:hover:text-white transition-colors"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>3D Presentation</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleMode('hud')}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-mono text-[11px] whitespace-nowrap bg-white dark:bg-hud-glass text-light-primary dark:text-dark-primary shadow-sm font-semibold"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Telemetry HUD</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-[11px] whitespace-nowrap bg-light-surface-dim dark:bg-dark-surface-container border border-sky-telemetry/25 dark:border-cyan-telemetry/30 text-deep-slate dark:text-dark-on-surface hover:border-sky-telemetry dark:hover:border-cyan-telemetry transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5 text-amber-hold" /> : <Moon className="w-3.5 h-3.5 text-sky-telemetry" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        <TelemetryHudView
          isDark={isDark}
          currentStep={currentStep}
          freeOrbit={freeOrbit}
          machineState={machineState}
          viewMode={viewMode}
          onSelectStep={handleSelectStep}
          onToggleFreeOrbit={() => setFreeOrbit((v) => !v)}
          onChangeMachineState={setMachineState}
          onChangeViewMode={setViewMode}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-alabaster-canvas dark:bg-slate-canvas flex flex-col justify-between overflow-hidden">
      {/* Full-Viewport 3D WebGL CAD Canvas */}
      <div className="absolute inset-0 z-0">
        <PpeThreeCanvas
          currentStep={currentStep}
          freeOrbit={freeOrbit}
          isDark={isDark}
          machineState={machineState}
          viewMode="ISOMETRIC"
          showHotspots={true}
          onSelectStep={handleSelectStep}
          onUserOrbitStart={() => {
            if (!freeOrbit) setFreeOrbit(true);
          }}
        />
      </div>

      {/* Top Header Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 p-4 pointer-events-none">
        <div className="pointer-events-auto frosted-emerald rounded-lg px-3.5 py-2 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded bg-emerald-verified/15 dark:bg-emerald-active/15 border border-emerald-verified/40 dark:border-emerald-active/45 flex items-center justify-center text-emerald-verified dark:text-emerald-active shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <h1 className="font-headline text-[15px] font-bold text-deep-slate dark:text-dark-on-surface leading-tight whitespace-nowrap">
              SMART SAFETY MONITORING PPE
            </h1>
            <p className="font-mono text-[10px] text-light-secondary dark:text-cyan-telemetry whitespace-nowrap">
              Usulan Hak Paten · Politeknik Gajah Tunggal, 2026
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="frosted-panel flex items-center p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => handleToggleMode('presentation')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono text-[11px] whitespace-nowrap bg-light-primary dark:bg-emerald-active text-white dark:text-dark-on-primary font-semibold"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>3D Presentation</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleMode('hud')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-mono text-[11px] whitespace-nowrap text-deep-slate dark:text-dark-on-surface hover:text-light-secondary dark:hover:text-cyan-telemetry transition-colors"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Telemetry HUD</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="frosted-panel inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-mono text-[11px] whitespace-nowrap text-deep-slate dark:text-dark-on-surface hover:border-sky-telemetry dark:hover:border-cyan-telemetry transition-colors"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-amber-hold" /> : <Moon className="w-3.5 h-3.5 text-sky-telemetry" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => setFreeOrbit((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-mono text-[11px] whitespace-nowrap transition-colors duration-150 ${
              freeOrbit
                ? 'bg-amber-hold-light dark:bg-amber-hold text-white border border-amber-hold-light shadow-md font-semibold'
                : 'frosted-panel text-deep-slate dark:text-dark-on-surface hover:border-sky-telemetry dark:hover:border-cyan-telemetry'
            }`}
          >
            {freeOrbit ? <Rotate3d className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
            <span>{freeOrbit ? 'Free Orbit Mode: ON' : 'Free Orbit Mode'}</span>
          </button>
        </div>
      </header>

      <PatentPresentationOverlay
        currentStep={currentStep}
        freeOrbit={freeOrbit}
        onSelectStep={handleSelectStep}
        onToggleFreeOrbit={() => setFreeOrbit((v) => !v)}
      />
    </div>
  );
}
