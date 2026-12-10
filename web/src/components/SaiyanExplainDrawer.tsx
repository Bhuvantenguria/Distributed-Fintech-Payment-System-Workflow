import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Languages,
  Square,
  Volume2,
  X,
} from "lucide-react";
import {
  useVoiceStudioAudio,
  VoiceLanguage,
} from "../hooks/useVoiceStudioAudio";
import { NARRATION_CATALOG } from "../simulation/narrationCatalog";
import { WorkflowStep } from "../simulation/types";

interface SaiyanExplainDrawerProps {
  prevStep: WorkflowStep | null;
  currentStep: WorkflowStep;
  nextStep: WorkflowStep | null;
  totalSteps: number;
}

export function SaiyanExplainDrawer({
  prevStep,
  currentStep,
  nextStep,
  totalSteps,
}: SaiyanExplainDrawerProps) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<VoiceLanguage>("en");
  const [audioAuto, setAudioAuto] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const { speaking, audioSourceLabel, play, stop } = useVoiceStudioAudio({
    narrationKey: currentStep.narrationKey,
    stepId: currentStep.id,
    language,
    audioEnabled: open && audioAuto,
    rate: 1,
  });

  // Close drawer when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const localized = NARRATION_CATALOG[currentStep.narrationKey];
  const saiyanSummary =
    language === "hi" ? localized.purposeHi : currentStep.purpose;
  const exampleLine =
    language === "hi" ? localized.exampleHi : currentStep.realWorldExample;

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2.5"
    >
      {/* Popped-up Animated Explanation Drawer */}
      <div
        role="dialog"
        aria-label="Step summary and Saiyan explanation"
        aria-hidden={!open}
        className={`w-[calc(100vw-2rem)] max-w-md origin-bottom-right rounded-2xl border border-amber-400/40 bg-slate-900/95 p-4 shadow-2xl shadow-black/70 backdrop-blur-md transition-all duration-200 ${
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none translate-y-3 scale-95 opacity-0 h-0 overflow-hidden p-0 border-0"
        }`}
      >
        {open && (
          <div className="flex max-h-[75vh] flex-col gap-3 overflow-y-auto text-xs">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/avatar/saiyan-head.png"
                  alt="Saiyan Guide"
                  className={`h-10 w-10 object-contain drop-shadow-[0_0_8px_rgba(250,204,21,0.55)] ${
                    speaking ? "animate-bounce" : ""
                  }`}
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-amber-300">
                      STEP {currentStep.stepNumber}/{totalSteps}
                    </span>
                    <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                      {audioSourceLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-white">
                    {currentStep.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  stop();
                  setOpen(false);
                }}
                className="rounded-lg border border-slate-700 bg-slate-950 p-1 text-slate-400 hover:text-white"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Language + Voice Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]">
                <Languages className="mx-1 h-3 w-3 text-slate-400" />
                <button
                  type="button"
                  onClick={() => setLanguage("en")}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    language === "en"
                      ? "bg-cyan-500 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage("hi")}
                  className={`rounded-md px-2 py-0.5 font-semibold ${
                    language === "hi"
                      ? "bg-amber-400 text-slate-950"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  हिंदी
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAudioAuto((v) => !v)}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-medium ${
                    audioAuto
                      ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                      : "border-slate-700 bg-slate-950 text-slate-300"
                  }`}
                >
                  {audioAuto ? "Auto Voice ON" : "Auto Voice OFF"}
                </button>
                <button
                  type="button"
                  onClick={() => (speaking ? stop() : void play())}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-400/25"
                >
                  {speaking ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3 w-3" />
                      {language === "hi" ? "सुनें" : "Explain"}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Current Step Summary */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 leading-relaxed">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                {language === "hi" ? "वर्तमान स्टेप" : "Current Step"}
              </div>
              <p className="mt-1 text-slate-100">{saiyanSummary}</p>
              <p className="mt-1.5 text-[11px] text-amber-200/90">
                <strong>{language === "hi" ? "उदाहरण: " : "Example: "}</strong>
                {exampleLine}
              </p>
            </div>

            {/* Previous & Next Step Summary */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  <ArrowLeft className="h-3 w-3" />
                  Previous Step
                </div>
                <p className="mt-1 text-[11px] text-slate-300">
                  {prevStep
                    ? `${prevStep.stepNumber}. ${prevStep.title}`
                    : "Start of workflow (no previous step)."}
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
                <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Next Step
                  <ArrowRight className="h-3 w-3" />
                </div>
                <p className="mt-1 text-[11px] text-slate-300">
                  {nextStep
                    ? `${nextStep.stepNumber}. ${nextStep.title}`
                    : "Final step of this scenario."}
                </p>
              </div>
            </div>

            {/* What We Expect: Happy Flow vs Edge Case */}
            <div className="grid grid-cols-1 gap-2">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Expected — Happy Flow
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-emerald-100">
                  {currentStep.happyExpectation}
                </p>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5">
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Expected — Edge Case
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-amber-100">
                  {currentStep.edgeCaseExpectation}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Little Animated Saiyan Trigger Icon */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex items-center gap-2 rounded-full border border-amber-400/60 bg-slate-900/95 p-1.5 pr-3.5 shadow-xl shadow-amber-500/20 backdrop-blur transition-transform duration-200 hover:scale-105"
        title="Open step summary & Saiyan explanation"
      >
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-amber-400/15">
          <span className="absolute inset-0 rounded-full border border-amber-400/50 animate-ping opacity-40" />
          <img
            src="/avatar/saiyan-head.png"
            alt="Saiyan Explainer"
            className="h-9 w-9 object-contain animate-saiyan-float drop-shadow-[0_0_8px_rgba(250,204,21,0.7)]"
          />
        </div>
        <div className="text-left">
          <div className="text-xs font-bold text-amber-300">
            {open ? "Close Guide" : "Step Guide"}
          </div>
          <div className="font-mono text-[10px] text-slate-300">
            Step {currentStep.stepNumber}/{totalSteps}
          </div>
        </div>
      </button>
    </div>
  );
}
