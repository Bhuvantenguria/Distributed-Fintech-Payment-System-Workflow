import { useEffect, useState } from "react";
import {
  BookOpenCheck,
  Compass,
  Languages,
  Play,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  useVoiceStudioAudio,
  VoiceLanguage,
} from "../hooks/useVoiceStudioAudio";
import { NARRATION_CATALOG } from "../simulation/narrationCatalog";
import { WorkflowStep } from "../simulation/types";
import { AvatarPose, FullBodySaiyanAvatar } from "./FullBodySaiyanAvatar";

interface SaiyanBuddyDrawerProps {
  step: WorkflowStep;
  totalSteps: number;
  isPlaying: boolean;
  audioEnabled: boolean;
  onAudioEnabledChange: (enabled: boolean) => void;
  onAdvanceStep: () => void;
  onStartGuidedDemo: () => void;
}

export function SaiyanBuddyDrawer({
  step,
  totalSteps,
  isPlaying,
  audioEnabled,
  onAudioEnabledChange,
  onAdvanceStep,
  onStartGuidedDemo,
}: SaiyanBuddyDrawerProps) {
  const [open, setOpen] = useState(true);
  const [tab, setTab] = useState<"mentor" | "guide">("mentor");
  const [language, setLanguage] = useState<VoiceLanguage>("en");
  const [rate, setRate] = useState<1 | 1.25>(1);
  const [kamehamehaBurst, setKamehamehaBurst] = useState(false);

  // Trigger exact 0.5s Kamehameha burst when an edge case resolves or transfer completes
  useEffect(() => {
    if (step.avatarCue !== "kamehameha") {
      setKamehamehaBurst(false);
      return;
    }
    setKamehamehaBurst(true);
    const timer = window.setTimeout(() => {
      setKamehamehaBurst(false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [step.id, step.avatarCue]);

  const effectivePose: AvatarPose =
    step.avatarCue === "kamehameha"
      ? kamehamehaBurst
        ? "kamehameha"
        : "triumph"
      : step.avatarCue;

  const localizedCatalog = NARRATION_CATALOG[step.narrationKey];
  const displayPurpose =
    language === "hi" ? localizedCatalog.purposeHi : step.purpose;
  const displayExample =
    language === "hi" ? localizedCatalog.exampleHi : step.realWorldExample;

  const { speaking, mouthLevel, audioSourceLabel, play, stop } =
    useVoiceStudioAudio({
      narrationKey: step.narrationKey,
      stepId: step.id,
      language,
      audioEnabled,
      rate,
      onPlaybackEnded: () => {
        if (isPlaying && audioEnabled) {
          onAdvanceStep();
        }
      },
    });

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 flex items-center gap-2.5 rounded-2xl border border-amber-400/50 bg-slate-900/95 px-3 py-2 shadow-2xl shadow-amber-500/15 backdrop-blur transition hover:scale-[1.02] hover:border-amber-300"
      >
        <div className="scale-50 -my-12 -mx-10">
          <FullBodySaiyanAvatar
            pose={effectivePose}
            mouthLevel={mouthLevel}
            speaking={speaking}
            dangerLabel={step.dangerLabel}
          />
        </div>
        <div className="text-left">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            Saiyan Guide ({language.toUpperCase()})
          </div>
          <div className="text-[11px] text-slate-300">
            {speaking ? "Speaking..." : "Open Buddy & Audio"}
          </div>
        </div>
      </button>
    );
  }

  return (
    <aside
      aria-label="Floating AI Super Saiyan Guide"
      className="fixed bottom-3 right-3 z-40 flex max-h-[86vh] w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border border-amber-400/40 bg-slate-900/95 shadow-2xl shadow-amber-500/15 backdrop-blur-md sm:bottom-4 sm:right-4 sm:w-[410px]"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-gradient-to-r from-amber-500/10 via-slate-900 to-cyan-500/10 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-xs font-bold tracking-wide text-amber-300">
            AI Saiyan Buddy
          </span>
          <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
            {audioSourceLabel}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Seamless Hindi / English Toggle */}
          <div
            role="group"
            aria-label="Voice and explanation language"
            className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]"
          >
            <Languages className="mx-1 h-3 w-3 text-slate-400" />
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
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
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
                language === "hi"
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              हिंदी
            </button>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-slate-700 bg-slate-950/70 p-1 text-slate-400 transition hover:text-white"
            title="Minimize Buddy"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Full-body Floating Avatar Stage */}
      <div className="relative flex flex-col items-center border-b border-slate-800/80 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.12),transparent_70%)] px-3 py-2">
        <FullBodySaiyanAvatar
          pose={effectivePose}
          mouthLevel={mouthLevel}
          speaking={speaking}
          dangerLabel={step.dangerLabel}
        />
      </div>

      {/* Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3.5 py-2 text-xs">
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setTab("mentor")}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition ${
              tab === "mentor"
                ? "border border-amber-400/40 bg-amber-400/20 text-amber-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            {language === "hi" ? "समझें" : "Step Guide"}
          </button>
          <button
            type="button"
            onClick={() => setTab("guide")}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium transition ${
              tab === "guide"
                ? "border border-cyan-400/40 bg-cyan-500/20 text-cyan-200"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            {language === "hi" ? "कैसे चलाएं" : "How to Run"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRate((r) => (r === 1 ? 1.25 : 1))}
            className="rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-300 hover:border-slate-500"
            title="Playback speed"
          >
            {rate}x
          </button>

          <button
            type="button"
            onClick={() => onAudioEnabledChange(!audioEnabled)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-medium transition ${
              audioEnabled
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"
            }`}
            title="Auto-narrate on every step"
          >
            {audioEnabled ? (
              <>
                <Volume2 className="h-3.5 w-3.5" />
                Auto ON
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" />
                Auto OFF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Explanation Body */}
      <div className="overflow-y-auto p-3.5 text-xs leading-relaxed">
        {tab === "mentor" ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-cyan-300">
                STEP {step.stepNumber} / {totalSteps}
                {isPlaying ? " · AUTO" : ""}
              </span>

              <button
                type="button"
                onClick={() => (speaking ? stop() : void play())}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20"
              >
                {speaking ? (
                  <>
                    <Square className="h-3 w-3 fill-current" />
                    {language === "hi" ? "रोकें" : "Stop"}
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3 w-3" />
                    {language === "hi" ? "सुनें" : "Speak"}
                  </>
                )}
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                {language === "hi" ? "इस स्टेप का उद्देश्य" : "Purpose"}
              </div>
              <p className="mt-1 text-slate-200">{displayPurpose}</p>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                {language === "hi" ? "आसान उदाहरण" : "Real-World Example"}
              </div>
              <p className="mt-1 text-amber-100/90">{displayExample}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <ol className="flex flex-col gap-2 text-slate-300">
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <strong className="text-amber-300">1.</strong>{" "}
                {language === "hi"
                  ? "ऊपर से कोई भी Scenario चुनें (जैसे Happy Path, Double-Spend या Kafka Outage)।"
                  : "Pick a scenario above (Happy Path, Double-Spend, or Kafka Outage)."}
              </li>
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <strong className="text-amber-300">2.</strong>{" "}
                {language === "hi"
                  ? "Next / Auto-Play दबाएं और देखें कि अवतार हर खतरे को रोककर अंत में Kamehameha से केस कैसे हल करता है।"
                  : "Click Next or Auto-Play to watch the avatar brace against edge cases and fire a 0.5s Kamehameha when resolved."}
              </li>
              <li className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                <strong className="text-amber-300">3.</strong>{" "}
                {language === "hi"
                  ? "ऊपर EN / हिंदी और Auto ON से आप VoiceStudio की आवाज़ के साथ पूरा फ्लो सुन सकते हैं।"
                  : "Toggle EN / हिंदी and Auto ON for VoiceStudio lip-synced narration."}
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setTab("mentor");
                onAudioEnabledChange(true);
                onStartGuidedDemo();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {language === "hi"
                ? "आवाज़ के साथ गाइडेड डेमो शुरू करें"
                : "Start Guided Demo with Voice"}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
