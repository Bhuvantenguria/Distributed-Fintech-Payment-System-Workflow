import { useCallback, useEffect, useRef, useState } from "react";
import { NARRATION_CATALOG, NarrationKey } from "../simulation/narrationCatalog";

export type VoiceLanguage = "en" | "hi";

interface UseVoiceStudioAudioOptions {
  narrationKey: NarrationKey;
  stepId: string;
  language: VoiceLanguage;
  audioEnabled: boolean;
  rate: number;
  customText?: string;
  onPlaybackEnded?: () => void;
}

export function useVoiceStudioAudio({
  narrationKey,
  stepId,
  language,
  audioEnabled,
  rate,
  customText,
  onPlaybackEnded,
}: UseVoiceStudioAudioOptions) {
  const [speaking, setSpeaking] = useState(false);
  const [mouthLevel, setMouthLevel] = useState(0);
  const [audioSourceLabel, setAudioSourceLabel] = useState<
    "VoiceStudio" | "Browser TTS"
  >("VoiceStudio");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const fallbackPulseRef = useRef<number | null>(null);

  const onPlaybackEndedRef = useRef(onPlaybackEnded);
  onPlaybackEndedRef.current = onPlaybackEnded;

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fallbackPulseRef.current !== null) {
      window.clearInterval(fallbackPulseRef.current);
      fallbackPulseRef.current = null;
    }
    setMouthLevel(0);
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    stopLoops();
    setSpeaking(false);
  }, [stopLoops]);

  const startAnalyserLoop = useCallback(() => {
    const analyser = analyserRef.current;
    if (!analyser) return;
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sumSq = 0;
      for (let i = 0; i < data.length; i++) {
        const centered = (data[i] - 128) / 128;
        sumSq += centered * centered;
      }
      const rms = Math.sqrt(sumSq / data.length);
      // Scale speech RMS smoothly into 0..1 lip aperture
      const normalized = Math.min(1, Math.max(0, rms * 4.5));
      setMouthLevel(normalized);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const speakBrowserFallback = useCallback(
    (text: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "hi" ? "hi-IN" : "en-IN";
      utterance.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const match =
        voices.find((v) =>
          v.lang.toLowerCase().startsWith(language === "hi" ? "hi" : "en"),
        ) ?? null;
      if (match) utterance.voice = match;

      utterance.onstart = () => {
        setAudioSourceLabel("Browser TTS");
        setSpeaking(true);
        fallbackPulseRef.current = window.setInterval(() => {
          setMouthLevel(0.25 + Math.random() * 0.65);
        }, 95);
      };
      utterance.onend = () => {
        stopLoops();
        setSpeaking(false);
        onPlaybackEndedRef.current?.();
      };
      utterance.onerror = () => {
        stopLoops();
        setSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    },
    [language, rate, stopLoops],
  );

  const play = useCallback(async () => {
    stop();

    const clipUrl = `/audio/${language}/${narrationKey}.mp3`;
    const fallbackText =
      customText ?? NARRATION_CATALOG[narrationKey][language];

    try {
      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.crossOrigin = "anonymous";
      }
      const audio = audioRef.current;
      audio.src = clipUrl;
      audio.playbackRate = rate;

      // Lazy-create Web Audio graph for real-time lip-sync
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;

      if (AudioCtx && !audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current && !sourceNodeRef.current) {
        const ctx = audioCtxRef.current;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        const source = ctx.createMediaElementSource(audio);
        source.connect(analyser);
        analyser.connect(ctx.destination);
        analyserRef.current = analyser;
        sourceNodeRef.current = source;
      }

      if (audioCtxRef.current?.state === "suspended") {
        await audioCtxRef.current.resume();
      }

      audio.onplay = () => {
        setAudioSourceLabel("VoiceStudio");
        setSpeaking(true);
        startAnalyserLoop();
      };
      audio.onended = () => {
        stopLoops();
        setSpeaking(false);
        onPlaybackEndedRef.current?.();
      };
      audio.onerror = () => {
        stopLoops();
        speakBrowserFallback(fallbackText);
      };

      await audio.play();
    } catch {
      stopLoops();
      speakBrowserFallback(fallbackText);
    }
  }, [
    customText,
    language,
    narrationKey,
    rate,
    speakBrowserFallback,
    startAnalyserLoop,
    stop,
    stopLoops,
  ]);

  useEffect(() => {
    if (audioEnabled) {
      void play();
    } else {
      stop();
    }
    return () => {
      stop();
    };
  }, [audioEnabled, language, stepId, play, stop]);

  useEffect(() => {
    return () => {
      stop();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, [stop]);

  return {
    speaking,
    mouthLevel,
    audioSourceLabel,
    play,
    stop,
  };
}
