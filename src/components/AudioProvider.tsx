"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const AUDIO_SRC = "/audio/king-srk-theme.mp3";
/** Brass hit right before "Sirf ek hi naam... They call him King with the capital K, we say SRK!" */
export const HERO_SYNC_TIME = 44.5;
/** Loop restart point (brass fanfare drop) so the soundtrack stays energetic */
const LOOP_START_TIME = 33.0;

type AudioCtx = {
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  hasStarted: boolean;
  isHookActive: boolean;
  activeLyric: string | null;
  playFrom: (seconds?: number) => Promise<void>;
  togglePlay: () => Promise<void>;
  setVolume: (v: number) => void;
  toggleMute: () => void;
  seek: (seconds: number) => void;
  markStarted: () => void;
};

const Ctx = createContext<AudioCtx | null>(null);

function getLyricForTime(t: number): string | null {
  if (t >= 45.8 && t < 47.4) return "Sirf ek hi naam...";
  if (t >= 47.4 && t <= 51.6) return "They call him KING with the capital K · We say SRK";
  if (t >= 57.6 && t <= 61.8) return "They call him KING with the capital K · We say SRK";
  if (t > 65.5 && t <= 69.2) return "It’s the showtime.";
  return null;
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.78);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(74);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const audio = new Audio(AUDIO_SRC);
    audio.preload = "auto";
    audio.volume = 0.78;
    audioRef.current = audio;

    const onTime = () => setCurrentTime(audio.currentTime);
    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      audio.currentTime = LOOP_START_TIME;
      audio.play().catch(() => setIsPlaying(false));
    };

    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("durationchange", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("durationchange", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  const markStarted = useCallback(() => setHasStarted(true), []);

  const playFrom = useCallback(async (seconds?: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    setHasStarted(true);
    if (typeof seconds === "number" && Number.isFinite(seconds)) {
      audio.currentTime = Math.max(0, Math.min(seconds, audio.duration || 74));
      setCurrentTime(audio.currentTime);
    }
    try {
      await audio.play();
    } catch {
      setIsPlaying(false);
    }
  }, []);

  const togglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    // If the visitor hasn't started the soundtrack yet, start right at the iconic SRK build-up
    const startAt = !hasStarted && audio.currentTime < 1 ? HERO_SYNC_TIME : undefined;
    await playFrom(startAt);
  }, [hasStarted, playFrom]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = clamped;
      if (clamped > 0 && audio.muted) {
        audio.muted = false;
        setIsMuted(false);
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = !audio.muted;
    audio.muted = next;
    setIsMuted(next);
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const max = audio.duration && Number.isFinite(audio.duration) ? audio.duration : 74;
    const target = Math.max(0, Math.min(seconds, max));
    audio.currentTime = target;
    setCurrentTime(target);
  }, []);

  const isHookActive =
    isPlaying &&
    !isMuted &&
    ((currentTime >= 45.8 && currentTime <= 52.0) || (currentTime >= 57.6 && currentTime <= 63.8));

  const activeLyric = isPlaying && !isMuted ? getLyricForTime(currentTime) : null;

  const value = useMemo<AudioCtx>(
    () => ({
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      hasStarted,
      isHookActive,
      activeLyric,
      playFrom,
      togglePlay,
      setVolume,
      toggleMute,
      seek,
      markStarted,
    }),
    [
      isPlaying,
      isMuted,
      volume,
      currentTime,
      duration,
      hasStarted,
      isHookActive,
      activeLyric,
      playFrom,
      togglePlay,
      setVolume,
      toggleMute,
      seek,
      markStarted,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAudio() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAudio must be used inside AudioProvider");
  return ctx;
}
