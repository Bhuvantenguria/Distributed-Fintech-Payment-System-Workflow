import { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Languages,
  Lightbulb,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCompanion } from "../companion/CompanionContext";
import { computeAvatarFlightPosition } from "../companion/placement";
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

  const [dockOpen, setDockOpen] = useState(true);
  const [avatarVisible, setAvatarVisible] = useState(true);
  const [readModeOpen, setReadModeOpen] = useState(true);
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
  const activeTargetId = !avatarVisible
    ? null
    : isTourActive
      ? currentTourStep.targetId
      : "active-service-node";

  const targetRect = useTargetTracker(activeTargetId, avatarVisible);
  const flight = useMemo(
    () =>
      computeAvatarFlightPosition(
        targetRect,
        viewport.width,
        viewport.height,
        dockOpen ? 235 : 84,
      ),
    [targetRect, viewport.width, viewport.height, dockOpen],
  );

  // Flight & landing animation when avatar moves between targets
  const prevPosRef = useRef({ x: flight.avatarX, y: flight.avatarY });
  const [flightPhase, setFlightPhase] = useState<"none" | "fly" | "land">("none");
  const [flyBankAngle, setFlyBankAngle] = useState(0);

  useEffect(() => {
    if (!avatarVisible) return;
    const dx = flight.avatarX - prevPosRef.current.x;
    const dy = flight.avatarY - prevPosRef.current.y;
    const dist = Math.hypot(dx, dy);
    prevPosRef.current = { x: flight.avatarX, y: flight.avatarY };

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
  }, [flight.avatarX, flight.avatarY, avatarVisible]);

  // Charge (150ms) -> 0.5s Kamehameha beam -> ThumbsUp/Celebrate
  const desiredGesture: CompanionGesture = isTourActive
    ? currentTourStep.gesture
    : simStep.avatarCue === "calm"
      ? "hover"
      : simStep.avatarCue === "analyze"
        ? "explain"
        : simStep.avatarCue;

  const [kamePhase, setKamePhase] = useState<"none" | "charge" | "beam">("none");
  const activeStepKey = isTourActive
    ? `${currentTourStep.id}-${replayNonce}`
    : `${simStep.id}-${replayNonce}`;

  useEffect(() => {
    if (desiredGesture !== "kamehameha") {
      setKamePhase("none");
      return;
    }
    setKamePhase("charge");
    const beamTimer = window.setTimeout(() => setKamePhase("beam"), 150);
    const doneTimer = window.setTimeout(() => setKamePhase("none"), 650);
    return () => {
      window.clearTimeout(beamTimer);
      window.clearTimeout(doneTimer);
    };
  }, [activeStepKey, desiredGesture]);

  const finalGesture: CompanionGesture =
    status === "paused" && isTourActive
      ? "idle"
      : flightPhase === "fly"
        ? "fly"
        : flightPhase === "land"
          ? "land"
          : desiredGesture === "kamehameha"
            ? kamePhase === "charge"
              ? "charge"
              : kamePhase === "beam"
                ? "kamehameha"
                : isTourActive
                  ? "celebrate"
                  : "thumbsUp"
            : desiredGesture;

  const activeNarrationKey = isTourActive
    ? currentTourStep.narrationKey
    : simStep.narrationKey;

  const { speaking, mouthLevel, audioSourceLabel, play, stop } =
    useVoiceStudioAudio({
      narrationKey: activeNarrationKey,
      stepId: activeStepKey,
      language,
      audioEnabled: audioEnabled && status !== "paused",
      rate,
      onPlaybackEnded: () => {
        if (!isTourActive && simPlaying && audioEnabled) {
          onAdvanceSimStep();
        }
      },
    });

  const localizedCatalog = NARRATION_CATALOG[activeNarrationKey];
  const titleText = isTourActive
    ? language === "hi"
      ? currentTourStep.titleHi
      : currentTourStep.titleEn
    : `${simStep.stepNumber}/${totalSimSteps}: ${simStep.title}`;

  const readText = isTourActive
    ? language === "hi"
      ? currentTourStep.promptHi
      : currentTourStep.promptEn
    : language === "hi"
      ? localizedCatalog.purposeHi
      : simStep.purpose;

  const exampleText = isTourActive
    ? language === "hi"
      ? localizedCatalog.exampleHi
      : NARRATION_CATALOG[currentTourStep.narrationKey].en
    : language === "hi"
      ? localizedCatalog.exampleHi
      : simStep.realWorldExample;

  const actionHint = isTourActive
    ? language === "hi"
      ? currentTourStep.actionHintHi
      : currentTourStep.actionHintEn
    : null;

  return (
    <>
      {/* LAYER 1: ONLY the character & target spotlight fly across the website */}
      {avatarVisible && (
        <div
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
          aria-hidden="true"
        >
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

          <div
            className="pointer-events-none fixed will-change-transform"
            style={{
              transform: `translate3d(${flight.avatarX}px, ${flight.avatarY}px, 0)`,
              transition: "transform 520ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <FullBodySaiyanAvatar
              gesture={finalGesture}
              mouthLevel={mouthLevel}
              speaking={speaking}
              pointDirection={flight.pointDirection}
              flyBankAngle={flyBankAngle}
              dangerLabel={!isTourActive ? simStep.dangerLabel : undefined}
              sizePx={flight.avatarSize}
            />
          </div>
        </div>
      )}

      {/* LAYER 2: Fixed Dock for Voice, Read Option, Examples & Tutorial Controls */}
      {!dockOpen ? (
        <button
          type="button"
          onClick={() => setDockOpen(true)}
          className="fixed bottom-3 right-3 z-50 flex items-center gap-2 rounded-2xl border border-amber-400/60 bg-slate-900/95 px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-2xl shadow-amber-500/20 backdrop-blur transition hover:scale-[1.02]"
        >
          <Sparkles className="h-4 w-4 text-amber-300" />
          <span>
            Companion Controls ({language === "hi" ? "हिंदी" : "EN"})
          </span>
        </button>
      ) : (
        <aside
          aria-label="Companion Voice, Examples & Controls Dock"
          className="fixed bottom-2 left-2 right-2 z-50 rounded-2xl border border-slate-700/90 bg-slate-900/95 p-3 shadow-2xl shadow-black/60 backdrop-blur-md sm:bottom-4 sm:left-auto sm:right-4 sm:w-[410px]"
        >
          {/* Fixed Header Controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-800 pb-2">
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
              {/* Language Toggle */}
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
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition ${
                  audioEnabled
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-950 text-slate-300 hover:text-white"
                }`}
                title="Toggle auto voice"
              >
                {audioEnabled ? (
                  <>
                    <Volume2 className="h-3 w-3" />
                    Auto
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3 w-3" />
                    Muted
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setReadModeOpen((v) => !v)}
                className={`rounded border p-1 transition ${
                  readModeOpen
                    ? "border-cyan-400/50 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-700 bg-slate-950 text-slate-400 hover:text-white"
                }`}
                title={readModeOpen ? "Hide Read & Examples" : "Show Read & Examples"}
              >
                <BookOpen className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setAvatarVisible((v) => !v)}
                className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white"
                title={avatarVisible ? "Hide flying character" : "Show flying character"}
              >
                {avatarVisible ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setDockOpen(false)}
                className="rounded border border-slate-700 bg-slate-950 p-1 text-slate-400 hover:text-white"
                title="Minimize dock"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Read & Examples Section (Fixed Place) */}
          {readModeOpen && (
            <div className="mt-2 max-h-40 overflow-y-auto text-xs leading-relaxed">
              <div className="font-semibold text-white">{titleText}</div>
              <p className="mt-1 text-slate-200">{readText}</p>

              <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-400/20 bg-amber-500/5 px-2.5 py-1.5 text-[11px] text-amber-100/90">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>
                  <strong className="text-amber-300">
                    {language === "hi" ? "उदाहरण: " : "Example: "}
                  </strong>
                  {exampleText}
                </span>
              </div>

              {actionHint && (
                <div className="mt-1.5 rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] font-medium text-cyan-200">
                  ▸ {actionHint}
                </div>
              )}
            </div>
          )}

          {/* Bottom Action Controls */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-800 pt-2 text-[11px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (speaking) {
                    stop();
                  } else {
                    replayCurrent();
                    void play();
                  }
                }}
                className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 font-medium text-amber-200 hover:bg-amber-400/20"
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
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200 hover:border-amber-400/50"
                >
                  <Compass className="h-3 w-3 text-amber-300" />
                  Restart Tour
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  replayCurrent();
                  void play();
                }}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 p-1 text-slate-300 hover:text-white"
                title="Replay step"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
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
        </aside>
      )}
    </>
  );
}
