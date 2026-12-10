import { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Compass,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { WorkflowStep } from "../simulation/types";
import { SaiyanAvatar } from "./SaiyanAvatar";

interface SaiyanBuddyDrawerProps {
  step: WorkflowStep;
  totalSteps: number;
  isPlaying: boolean;
  onStartGuidedDemo: () => void;
}

export function SaiyanBuddyDrawer({
  step,
  totalSteps,
  isPlaying,
  onStartGuidedDemo,
}: SaiyanBuddyDrawerProps) {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<"mentor" | "guide">("mentor");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [rate, setRate] = useState<1 | 1.25>(1);

  const speechSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const stopSpeech = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const speakCurrentStep = () => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    const text = `Step ${step.stepNumber}: ${step.title}. Purpose: ${step.purpose} Example: ${step.realWorldExample}`;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.startsWith("en") && v.name.includes("Natural")) ??
      voices.find((v) => v.lang.startsWith("en"));
    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (audioEnabled) {
      speakCurrentStep();
    } else {
      stopSpeech();
    }
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.id, audioEnabled, rate]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-3 rounded-2xl border border-amber-400/50 bg-slate-900/95 px-3.5 py-2.5 shadow-2xl shadow-amber-500/15 backdrop-blur transition hover:scale-[1.02] hover:border-amber-300"
      >
        <SaiyanAvatar outcome={step.outcome} speaking={speaking} size={42} />
        <div className="text-left">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI Saiyan Buddy
          </div>
          <div className="text-[11px] text-slate-300">
            {speaking ? "Speaking step guide..." : "Open guide & audio mode"}
          </div>
        </div>
      </button>
    );
  }

  return (
    <aside
      aria-label="AI Super Saiyan Buddy Guide"
      className="fixed bottom-4 right-4 z-40 flex max-h-[82vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-amber-400/40 bg-slate-900/95 shadow-2xl shadow-amber-500/15 backdrop-blur-md sm:w-[410px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-gradient-to-r from-amber-500/10 via-slate-900 to-cyan-500/10 px-4 py-3">
        <div className="flex items-center gap-3">
          <SaiyanAvatar outcome={step.outcome} speaking={speaking} size={56} />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-amber-300">
                Saiyan Architect Buddy
              </span>
              <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                LVL 9001
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              {speaking
                ? "Narrating step logic & example..."
                : isPlaying
                  ? `Auto-playing Step ${step.stepNumber}/${totalSteps}`
                  : "Free drawer + Voice mode"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-slate-700 bg-slate-950/70 p-1.5 text-slate-400 transition hover:text-white"
          title="Minimize Buddy Drawer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Mode Switch + Audio Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 text-xs">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("mentor")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
              tab === "mentor"
                ? "bg-amber-400/20 text-amber-200 border border-amber-400/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            Step Purpose
          </button>
          <button
            type="button"
            onClick={() => setTab("guide")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition ${
              tab === "guide"
                ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            How to Run
          </button>
        </div>

        {speechSupported && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRate((r) => (r === 1 ? 1.25 : 1))}
              className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-500"
              title="Toggle voice speed"
            >
              {rate}x
            </button>

            <button
              type="button"
              onClick={() => setAudioEnabled((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-medium transition ${
                audioEnabled
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
              }`}
              title="Automatically narrate every step"
            >
              {audioEnabled ? (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  Audio ON
                </>
              ) : (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  Audio OFF
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="overflow-y-auto p-4 text-xs leading-relaxed">
        {tab === "mentor" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                STEP {step.stepNumber} OF {totalSteps}
              </span>

              {speechSupported && (
                <button
                  type="button"
                  onClick={speaking ? stopSpeech : speakCurrentStep}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-400/20"
                >
                  {speaking ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      Stop Voice
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3 w-3" />
                      Speak Step
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-cyan-300">
                Purpose of This Step
              </div>
              <p className="mt-1 text-slate-200">{step.purpose}</p>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                Real-World Example
              </div>
              <p className="mt-1 text-amber-100/90">{step.realWorldExample}</p>
            </div>

            <p className="text-[11px] text-slate-400">
              Tip: Use <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono">←</kbd> /{" "}
              <kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono">→</kbd> keys to step through, or switch to{" "}
              <strong className="text-slate-200">How to Run</strong> for a quick tour.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-slate-200">
              Power up and see how 5 microservices move money safely without distributed database locks:
            </p>
            <ol className="flex flex-col gap-2 text-slate-300">
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <strong className="text-amber-300">1. Pick a Scenario:</strong> Start with{" "}
                <span className="font-mono text-cyan-300">Happy Path</span>, then test{" "}
                <span className="font-mono text-cyan-300">Double-Spend</span> or{" "}
                <span className="font-mono text-cyan-300">Kafka Outage</span>.
              </li>
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <strong className="text-amber-300">2. Step or Auto-Play:</strong> Click{" "}
                <span className="font-mono text-cyan-300">Next</span> or press{" "}
                <span className="font-mono text-cyan-300">Space</span> to watch each hop light up.
              </li>
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <strong className="text-amber-300">3. Watch DB Invariants:</strong> Check the pulsing cyan tabs below and confirm{" "}
                <span className="font-mono text-emerald-300">DEBIT == CREDIT</span>.
              </li>
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <strong className="text-amber-300">4. Turn On Audio Mode:</strong> Toggle{" "}
                <span className="font-mono text-emerald-300">Audio ON</span> above so I narrate each step aloud as you walk through!
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setTab("mentor");
                onStartGuidedDemo();
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Start Guided Demo (Happy Path)
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
