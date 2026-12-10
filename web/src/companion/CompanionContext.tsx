import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { VoiceLanguage } from "../hooks/useVoiceStudioAudio";
import { TUTORIAL_STEPS } from "./tutorialSteps";
import {
  CompanionActionEvent,
  CompanionMode,
  CompanionStatus,
  TutorialStep,
} from "./types";

interface CompanionContextValue {
  status: CompanionStatus;
  mode: CompanionMode;
  tourIndex: number;
  currentTourStep: TutorialStep;
  totalTourSteps: number;
  language: VoiceLanguage;
  audioEnabled: boolean;
  rate: 1 | 1.25;
  replayNonce: number;
  setLanguage: (lang: VoiceLanguage) => void;
  setAudioEnabled: (enabled: boolean) => void;
  toggleRate: () => void;
  startTour: () => void;
  pauseTour: () => void;
  resumeTour: () => void;
  skipTour: () => void;
  nextTourStep: () => void;
  prevTourStep: () => void;
  replayCurrent: () => void;
  setFollowMode: () => void;
  emitAction: (action: CompanionActionEvent) => void;
}

const CompanionContext = createContext<CompanionContextValue | null>(null);

export function CompanionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<CompanionStatus>("running");
  const [mode, setMode] = useState<CompanionMode>("tour");
  const [tourIndex, setTourIndex] = useState(0);
  const [language, setLanguage] = useState<VoiceLanguage>("en");
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [rate, setRate] = useState<1 | 1.25>(1);
  const [replayNonce, setReplayNonce] = useState(0);

  const currentTourStep =
    TUTORIAL_STEPS[Math.min(tourIndex, TUTORIAL_STEPS.length - 1)];

  const startTour = useCallback(() => {
    setMode("tour");
    setTourIndex(0);
    setStatus("running");
    setReplayNonce((n) => n + 1);
  }, []);

  const pauseTour = useCallback(() => {
    setStatus((prev) => (prev === "running" ? "paused" : prev));
  }, []);

  const resumeTour = useCallback(() => {
    setStatus("running");
  }, []);

  const skipTour = useCallback(() => {
    setStatus("completed");
    setMode("follow");
  }, []);

  const setFollowMode = useCallback(() => {
    setMode("follow");
    setStatus("completed");
  }, []);

  const nextTourStep = useCallback(() => {
    setTourIndex((prev) => {
      if (prev >= TUTORIAL_STEPS.length - 1) {
        setStatus("completed");
        setMode("follow");
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const prevTourStep = useCallback(() => {
    setMode("tour");
    setStatus("running");
    setTourIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const replayCurrent = useCallback(() => {
    setReplayNonce((n) => n + 1);
  }, []);

  const toggleRate = useCallback(() => {
    setRate((r) => (r === 1 ? 1.25 : 1));
  }, []);

  const emitAction = useCallback(
    (action: CompanionActionEvent) => {
      if (mode !== "tour" || status !== "running") return;
      const active = TUTORIAL_STEPS[tourIndex];
      if (active?.waitForAction === action) {
        nextTourStep();
      }
    },
    [mode, status, tourIndex, nextTourStep],
  );

  const value = useMemo<CompanionContextValue>(
    () => ({
      status,
      mode,
      tourIndex,
      currentTourStep,
      totalTourSteps: TUTORIAL_STEPS.length,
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
      prevTourStep,
      replayCurrent,
      setFollowMode,
      emitAction,
    }),
    [
      status,
      mode,
      tourIndex,
      currentTourStep,
      language,
      audioEnabled,
      rate,
      replayNonce,
      toggleRate,
      startTour,
      pauseTour,
      resumeTour,
      skipTour,
      nextTourStep,
      prevTourStep,
      replayCurrent,
      setFollowMode,
      emitAction,
    ],
  );

  return (
    <CompanionContext.Provider value={value}>
      {children}
    </CompanionContext.Provider>
  );
}

export function useCompanion(): CompanionContextValue {
  const ctx = useContext(CompanionContext);
  if (!ctx) {
    throw new Error("useCompanion must be used inside CompanionProvider");
  }
  return ctx;
}
