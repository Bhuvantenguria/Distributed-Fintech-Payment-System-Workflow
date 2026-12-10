import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { CompanionProvider, useCompanion } from "./companion/CompanionContext";
import { ArchitectureFlow } from "./components/ArchitectureFlow";
import { CustomRunnerPanel } from "./components/CustomRunnerPanel";
import { FloatingSaiyanCompanion } from "./components/FloatingSaiyanCompanion";
import { StateInspector } from "./components/StateInspector";
import { StepExplainer } from "./components/StepExplainer";
import {
  buildCustomTransferSteps,
  buildScenarioSteps,
  SCENARIOS,
} from "./simulation/engine";
import { CustomSimulationConfig, ScenarioId } from "./simulation/types";

const DEFAULT_CUSTOM: CustomSimulationConfig = {
  senderKey: "alice",
  receiverKey: "bob",
  amount: 2500,
  currency: "INR",
  idempotencyKey: "custom-pay-001",
  redisOnline: true,
  kafkaOnline: true,
  spoofSenderHeader: false,
  duplicateRetry: true,
};

export function App() {
  return (
    <CompanionProvider>
      <SimulatorWorkspace />
    </CompanionProvider>
  );
}

function SimulatorWorkspace() {
  const { audioEnabled, startTour, emitAction } = useCompanion();
  const [scenarioId, setScenarioId] = useState<ScenarioId>("happy-path");
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [customConfig, setCustomConfig] =
    useState<CustomSimulationConfig>(DEFAULT_CUSTOM);
  const [appliedCustomConfig, setAppliedCustomConfig] =
    useState<CustomSimulationConfig>(DEFAULT_CUSTOM);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const steps = useMemo(() => {
    if (scenarioId === "custom") {
      return buildCustomTransferSteps(appliedCustomConfig);
    }
    return buildScenarioSteps(scenarioId);
  }, [scenarioId, appliedCustomConfig]);

  const currentStep = steps[Math.min(stepIndex, steps.length - 1)];
  const scenarioMeta = SCENARIOS.find((s) => s.id === scenarioId);

  useEffect(() => {
    if (!playing || audioEnabled) return;
    const timer = window.setInterval(() => {
      setStepIndex((prev) => {
        if (prev >= steps.length - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [playing, audioEnabled, steps.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        setPlaying(false);
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === "ArrowLeft") {
        setPlaying(false);
        setStepIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === " ") {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [steps.length]);

  const selectScenario = (id: ScenarioId) => {
    setPlaying(false);
    setScenarioId(id);
    setStepIndex(0);
    if (id !== "custom") {
      setShowCustomBuilder(false);
    }
    emitAction("scenario-selected");
  };

  const runCustomSimulation = () => {
    setPlaying(false);
    setAppliedCustomConfig({ ...customConfig });
    setScenarioId("custom");
    setStepIndex(0);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div data-companion-target="header-brand">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-cyan-400" />
              <h1 className="text-base font-bold tracking-tight text-white sm:text-lg">
                Distributed Fintech Payment System — Interactive Code Simulator
              </h1>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Step-by-step visualization of Saga orchestration, Transactional Outbox, Double-Entry Ledgering, Idempotency &amp; Recovery.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startTour}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/20"
            >
              <Compass className="h-3.5 w-3.5" />
              Guided Tour
            </button>
            <a
              href="https://github.com/Bhuvantenguria/Distributed-Fintech-Payment-System-Workflow"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-cyan-300"
            >
              Source Repository
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-5 pb-56 sm:px-6 sm:pb-48">
        {/* Scenario Picker + Playback Controls */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              data-companion-target="scenario-picker"
              className="flex flex-wrap gap-1.5"
            >
              {SCENARIOS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => selectScenario(s.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    scenarioId === s.id
                      ? "border-cyan-400 bg-cyan-500/20 text-white"
                      : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  <span>{s.shortLabel}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                    {s.badge}
                  </span>
                </button>
              ))}

              <button
                type="button"
                data-companion-target="custom-builder-btn"
                onClick={() => {
                  setShowCustomBuilder((v) => !v);
                  emitAction("custom-builder-opened");
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  showCustomBuilder || scenarioId === "custom"
                    ? "border-violet-400 bg-violet-500/20 text-violet-100"
                    : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Custom Builder
              </button>
            </div>

            {/* Playback controls */}
            <div
              data-companion-target="playback-next"
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((p) => Math.max(0, p - 1));
                }}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>

              <button
                type="button"
                onClick={() => {
                  if (stepIndex >= steps.length - 1) {
                    setStepIndex(0);
                  }
                  setPlaying((p) => !p);
                  emitAction("step-advanced");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
              >
                {playing ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {stepIndex >= steps.length - 1 ? "Replay" : "Auto-Play"}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex((p) => Math.min(steps.length - 1, p + 1));
                  emitAction("step-advanced");
                }}
                disabled={stepIndex >= steps.length - 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(0);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-500"
                title="Reset scenario to Step 1"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
            <p className="text-slate-300">
              {scenarioMeta
                ? scenarioMeta.description
                : "Custom interactive transfer trace built from your selected parameters and failure toggles."}
            </p>
            {scenarioMeta && (
              <span className="rounded-md bg-slate-800/80 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
                Invariant: {scenarioMeta.keyGuarantee}
              </span>
            )}
          </div>

          {/* Clickable step stepper */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {steps.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setPlaying(false);
                  setStepIndex(idx);
                }}
                className={`rounded-md border px-2 py-1 text-left font-mono text-[11px] transition ${
                  idx === stepIndex
                    ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                    : idx < stepIndex
                      ? "border-slate-700 bg-slate-800/60 text-slate-300"
                      : "border-slate-800 bg-slate-950/60 text-slate-500 hover:text-slate-300"
                }`}
              >
                {s.stepNumber}. {s.title}
              </button>
            ))}
          </div>
        </section>

        {showCustomBuilder && (
          <CustomRunnerPanel
            config={customConfig}
            onChange={setCustomConfig}
            onRun={runCustomSimulation}
          />
        )}

        <ArchitectureFlow
          activeNode={currentStep.activeNode}
          fromNode={currentStep.fromNode}
          toNode={currentStep.toNode}
          label={currentStep.httpOrTopicLabel}
          outcome={currentStep.outcome}
          infra={currentStep.snapshot.infra}
        />

        <StepExplainer step={currentStep} totalSteps={steps.length} />

        <StateInspector snapshot={currentStep.snapshot} />
      </main>

      <FloatingSaiyanCompanion
        simStep={currentStep}
        totalSimSteps={steps.length}
        simPlaying={playing}
        onAdvanceSimStep={() => {
          setStepIndex((prev) => {
            if (prev >= steps.length - 1) {
              setPlaying(false);
              return prev;
            }
            return prev + 1;
          });
        }}
      />
    </div>
  );
}
