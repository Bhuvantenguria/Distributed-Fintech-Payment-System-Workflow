import { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronRight,
  Compass,
  Languages,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCompanion } from "../companion/CompanionContext";
import { computeCompanionPlacement } from "../companion/placement";
import { CompanionGesture } from "../companion/types";
import { useTargetTracker } from "../companion/useTargetTracker";
import { useVoiceStudioAudio } from "../hooks/useVoiceStudioAudio";
import { NARRATION_CATALOG } from "../simulation/narrationCatalog";
import { WorkflowStep } from "../simulation/types";
import { FullBodySaiyanAvatar } from "./FullBodySaiyanAvatar";

interface FloatingSaiyanCompanionProps {
  simStep: WorkflowStep;
  totalSimSteps: number;
  simPlaying: boolean;
  onAdvanceSimStep: () => void;
}

export function FloatingSaiyanCompanion({
  simStep,
  totalSimSteps,
  simPlaying,
  onAdvanceSimStep,
}: FloatingSaiyanCompanionProps) {
  const {
    status,
    mode,
    tourIndex,
    currentTourStep,
    totalTourSteps,
    language,
    audioEnabled,
    rate,
    replayNonce,
    setLanguage,
    setAudioEnabled,
    toggleRate,
    startTour,
    pauseTour,
    resumeTour,
    skipTour,
    nextTourStep,
    replayCurrent,
  } = useCompanion();

  const [minimized, setMinimized] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isTourActive = mode === "tour" && status !== "completed";
  const activeTargetId = minimized
    ? null
    : isTourActive
      ? currentTourStep.targetId
      : "active-service-node";

  const targetRect = useTargetTracker(activeTargetId, !minimized);
  const placement = useMemo(
    () =>
      computeCompanionPlacement(targetRect, viewport.width, viewport.height),
    [targetRect, viewport.width, viewport.height],
  );

  // Flight & landing state transitions whenever target coordinates move significantly
  const prevPosRef = useRef({ x: placement.avatarX, y: placement.avatarY });
  const [flightPhase, setFlightPhase] = useState<"none" | "fly" | "land">("none");
  const [flyBankAngle, setFlyBankAngle] = useState(0);

  useEffect(() => {
    if (minimized) return;
    const dx = placement.avatarX - prevPosRef.current.x;
    const dy = placement.avatarY - prevPosRef.current.y;
    const dist = Math.hypot(dx, dy);
    prevPosRef.current = { x: placement.avatarX, y: placement.avatarY };

    if (dist > 28) {
      setFlyBankAngle(dx >= 0 ? 12 : -12);
      setFlightPhase("fly");
      const landTimer = window.setTimeout(() => {
        setFlightPhase("land");
      }, 480);
      const settleTimer = window.setTimeout(() => {
        setFlightPhase("none");
      }, 720);
      return () => {
        window.clearTimeout(landTimer);
        window.clearTimeout(settleTimer);
      };
    }
  }, [placement.avatarX, placement.avatarY, minimized]);

  // 0.5-second Kamehameha burst when resolving edge cases or completing
  const desiredGesture: CompanionGesture = isTourActive
    ? currentTourStep.gesture
    : simStep.avatarCue === "calm"
      ? "hover"
      : simStep.avatarCue === "analyze"
        ? "explain"
        : simStep.avatarCue;

  const [kamehamehaBurst, setKamehamehaBurst] = useState(false);
  const activeStepKey = isTourActive
    ? `${currentTourStep.id}-${replayNonce}`
    : `${simStep.id}-${replayNonce}`;

  useEffect(() => {
    if (desiredGesture !== "kamehameha") {
      setKamehamehaBurst(false);
      return;
    }
    setKamehamehaBurst(true);
    const timer = window.setTimeout(() => {
      setKamehamehaBurst(false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [activeStepKey, desiredGesture]);

  const finalGesture: CompanionGesture =
    status === "paused" && isTourActive
      ? "idle"
      : flightPhase === "fly"
        ? "fly"
        : flightPhase === "land"
          ? "land"
          : desiredGesture === "kamehameha"
            ? kamehamehaBurst
              ? "kamehameha"
              : "celebrate"
            : desiredGesture;

  const activeNarrationKey = isTourActive
    ? currentTourStep.narrationKey
    : simStep.narrationKey;

  const { speaking, mouthLevel, audioSourceLabel, play, stop } =
    useVoiceStudioAudio({
      narrationKey: activeNarrationKey,
      stepId: activeStepKey,
      language,
      audioEnabled: audioEnabled && !minimized && status !== "paused",
      rate,
      onPlaybackEnded: () => {
        if (!isTourActive && simPlaying && audioEnabled) {
          onAdvanceSimStep();
        }
      },
    });

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex items-center gap-2.5 rounded-2xl border border-amber-400/60 bg-slate-900/95 px-3.5 py-2 shadow-2xl shadow-amber-500/20 backdrop-blur transition hover:scale-105"
        >
          <Sparkles className="h-4 w-4 text-amber-300 animate-pulse" />
          <span className="text-xs font-bold text-amber-200">
            Summon Saiyan Guide ({language.toUpperCase()})
          </span>
        </button>
      </div>
    );
  }

  const localizedCatalog = NARRATION_CATALOG[activeNarrationKey];
  const titleText = isTourActive
    ? language === "hi"
      ? currentTourStep.titleHi
      : currentTourStep.titleEn
    : `${simStep.stepNumber}/${totalSimSteps}: ${simStep.title}`;

  const bodyText = isTourActive
    ? language === "hi"
      ? currentTourStep.promptHi
      : currentTourStep.promptEn
    : language === "hi"
      ? localizedCatalog.purposeHi
      : simStep.purpose;

  const extraExample = !isTourActive
    ? language === "hi"
      ? localizedCatalog.exampleHi
      : simStep.realWorldExample
    : null;

  const actionHint = isTourActive
    ? language === "hi"
      ? currentTourStep.actionHintHi
      : currentTourStep.actionHintEn
    : null;

  return (
    <div
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
      aria-live="polite"
    >
      {/* Glowing Non-Blocking Spotlight Ring around Active Element */}
      {targetRect && (
        <div
          className="pointer-events-none fixed rounded-xl transition-all duration-500 animate-spotlight-pulse"
          style={{
            left: targetRect.left - 5,
            top: targetRect.top - 5,
            width: targetRect.width + 10,
            height: targetRect.height + 10,
          }}
        />
      )}

      {/* Flying Full-Body Avatar */}
      <div
        className="pointer-events-none fixed will-change-transform"
        style={{
          transform: `translate3d(${placement.avatarX}px, ${placement.avatarY}px, 0)`,
          transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <FullBodySaiyanAvatar
          gesture={finalGesture}
          mouthLevel={mouthLevel}
          speaking={speaking}
          pointDirection={placement.pointDirection}
          flyBankAngle={flyBankAngle}
          dangerLabel={!isTourActive ? simStep.dangerLabel : undefined}
          compact={placement.isMobile}
        />
      </div>

      {/* Interactive Speech Bubble (Collision-Free) */}
      <div
        className="pointer-events-auto fixed rounded-2xl border border-amber-400/50 bg-slate-900/95 p-3 shadow-2xl shadow-cyan-500/15 backdrop-blur-md"
        style={{
          width: placement.bubbleWidth,
          transform: `translate3d(${placement.bubbleX}px, ${placement.bubbleY}px, 0)`,
          transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Top HUD Bar */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              {isTourActive
                ? `TOUR ${tourIndex + 1}/${totalTourSteps}`
                : "LIVE FOLLOW"}
            </span>
            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
              {audioSourceLabel}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* Hindi / English Toggle */}
            <div className="inline-flex items-center rounded-md border border-slate-700 bg-slate-950 p-0.5 text-[10px]">
              <Languages className="mx-0.5 h-3 w-3 text-slate-400" />
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`rounded px-1.5 py-0.5 font-semibold ${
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
                className={`rounded px-1.5 py-0.5 font-semibold ${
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
              onClick={toggleRate}
              className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-300 hover:border-slate-500"
              title="Voice speed"
            >
              {rate}x
            </button>

            <button
              type="button"
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={`rounded border p-1 transition ${
                audioEnabled
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                  : "border-slate-700 bg-slate-950 text-slate-400 hover:text-white"
              }`}
              title={audioEnabled ? "Mute auto-narration" : "Enable auto-narration"}
            >
              {audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                stop();
                setMinimized(true);
              }}
              className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-400 hover:text-white"
              title="Minimize companion"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Speech Content */}
        <div className="text-xs leading-relaxed">
          <div className="font-semibold text-white">{titleText}</div>
          <p className="mt-1 text-slate-200">{bodyText}</p>
          {extraExample && (
            <p className="mt-1.5 rounded-lg border border-amber-400/20 bg-amber-500/5 px-2 py-1 text-[11px] text-amber-100/90">
              <strong className="text-amber-300">
                {language === "hi" ? "उदाहरण: " : "Example: "}
              </strong>
              {extraExample}
            </p>
          )}
          {actionHint && (
            <div className="mt-1.5 rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] font-medium text-cyan-200">
              ▸ {actionHint}
            </div>
          )}
        </div>

        {/* Tutorial / Playback Action Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-800 pt-2 text-[11px]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                replayCurrent();
                void play();
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 hover:border-amber-400/50"
              title="Replay audio explanation"
            >
              <RotateCcw className="h-3 w-3" />
              {speaking ? "..." : "Replay"}
            </button>

            {isTourActive ? (
              <button
                type="button"
                onClick={status === "paused" ? resumeTour : pauseTour}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 hover:border-slate-500"
              >
                {status === "paused" ? (
                  <>
                    <Play className="h-3 w-3" />
                    Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-3 w-3" />
                    Pause
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={startTour}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-amber-200 hover:bg-amber-400/20"
              >
                <Compass className="h-3 w-3" />
                Restart Tour
              </button>
            )}
          </div>

          {isTourActive && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={skipTour}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-slate-400 hover:text-white"
              >
                <SkipForward className="h-3 w-3" />
                Skip
              </button>
              <button
                type="button"
                onClick={nextTourStep}
                className="inline-flex items-center gap-1 rounded-md bg-cyan-500 px-2.5 py-1 font-semibold text-slate-950 hover:bg-cyan-400"
              >
                {tourIndex >= totalTourSteps - 1 ? "Finish" : "Next"}
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
