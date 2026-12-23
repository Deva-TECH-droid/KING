"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

export type TrackId = "theme" | "swagat";

const TRACKS: Record<TrackId, { src: string; title: string; startAt: number; loopAt: number }> = {
  theme: {
    src: "/audio/king-srk-theme.mp3",
    title: "KING · SRK ANTHEM",
    startAt: 45.8,
    loopAt: 45.8,
  },
  swagat: {
    src: "/audio/karo-swagat.mp3",
    title: "KARO SWAGAT · KING",
    startAt: 26.8,
    loopAt: 26.8,
  },
};

/** Exact main line start: "Sirf ek hi naam... They call him King with the capital K, we say SRK!" */
export const HERO_SYNC_TIME = 45.8;
const CROSSFADE_MS = 850;

type AudioCtx = {
  activeTrack: TrackId;
  trackTitle: string;
  isPlaying: boolean;
  isMuted: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  hasStarted: boolean;
  isHookActive: boolean;
  activeLyric: string | null;
  playFrom: (seconds?: number, track?: TrackId) => Promise<void>;
  togglePlay: () => Promise<void>;
  switchTrack: (track: TrackId) => Promise<void>;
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
  const audiosRef = useRef<Record<TrackId, HTMLAudioElement> | null>(null);
  const activeTrackRef = useRef<TrackId>("theme");
  const volumeRef = useRef(0.78);
  const isMutedRef = useRef(false);
  const isPlayingRef = useRef(false);
  const fadeRafRef = useRef<number | null>(null);

  const [activeTrack, setActiveTrack] = useState<TrackId>("theme");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(0.78);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(74);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const theme = new Audio(TRACKS.theme.src);
    theme.preload = "auto";
    theme.volume = volumeRef.current;

    const swagat = new Audio(TRACKS.swagat.src);
    swagat.preload = "auto";
    swagat.volume = 0;

    audiosRef.current = { theme, swagat };

    const syncStateFromActive = () => {
      const cur = audiosRef.current?.[activeTrackRef.current];
      if (!cur) return;
      setCurrentTime(cur.currentTime);
      if (Number.isFinite(cur.duration) && cur.duration > 0) {
        setDuration(cur.duration);
      }
      const playing = !cur.paused;
      isPlayingRef.current = playing;
      setIsPlaying(playing);
    };

    const onThemeTime = () => {
      if (activeTrackRef.current === "theme") setCurrentTime(theme.currentTime);
    };
    const onSwagatTime = () => {
      if (activeTrackRef.current === "swagat") setCurrentTime(swagat.currentTime);
    };
    const onThemeMeta = () => {
      if (activeTrackRef.current === "theme" && Number.isFinite(theme.duration) && theme.duration > 0) {
        setDuration(theme.duration);
      }
    };
    const onSwagatMeta = () => {
      if (activeTrackRef.current === "swagat" && Number.isFinite(swagat.duration) && swagat.duration > 0) {
        setDuration(swagat.duration);
      }
    };
    const onThemeEnd = () => {
      theme.currentTime = TRACKS.theme.loopAt;
      theme.play().catch(syncStateFromActive);
    };
    const onSwagatEnd = () => {
      swagat.currentTime = TRACKS.swagat.loopAt;
      swagat.play().catch(syncStateFromActive);
    };

    theme.addEventListener("timeupdate", onThemeTime);
    theme.addEventListener("loadedmetadata", onThemeMeta);
    theme.addEventListener("durationchange", onThemeMeta);
    theme.addEventListener("play", syncStateFromActive);
    theme.addEventListener("pause", syncStateFromActive);
    theme.addEventListener("ended", onThemeEnd);

    swagat.addEventListener("timeupdate", onSwagatTime);
    swagat.addEventListener("loadedmetadata", onSwagatMeta);
    swagat.addEventListener("durationchange", onSwagatMeta);
    swagat.addEventListener("play", syncStateFromActive);
    swagat.addEventListener("pause", syncStateFromActive);
    swagat.addEventListener("ended", onSwagatEnd);

    // Try starting the theme song's main line the instant the website opens.
    // If the browser blocks unmuted autoplay, unlock on the very first user gesture anywhere.
    let unlocked = false;
    const removeUnlock = () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("touchstart", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
    const unlockOnGesture = () => {
      if (unlocked) return;
      unlocked = true;
      removeUnlock();
      if (activeTrackRef.current === "theme" && theme.paused) {
        if (theme.currentTime < HERO_SYNC_TIME) theme.currentTime = HERO_SYNC_TIME;
        theme.volume = volumeRef.current;
        theme.muted = isMutedRef.current;
        theme.play().then(() => {
          setHasStarted(true);
          syncStateFromActive();
        }).catch(() => {});
      }
    };

    theme.currentTime = HERO_SYNC_TIME;
    theme.play()
      .then(() => {
        unlocked = true;
        setHasStarted(true);
        syncStateFromActive();
      })
      .catch(() => {
        window.addEventListener("pointerdown", unlockOnGesture, { passive: true });
        window.addEventListener("touchstart", unlockOnGesture, { passive: true });
        window.addEventListener("keydown", unlockOnGesture);
      });

    return () => {
      removeUnlock();
      if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
      theme.removeEventListener("timeupdate", onThemeTime);
      theme.removeEventListener("loadedmetadata", onThemeMeta);
      theme.removeEventListener("durationchange", onThemeMeta);
      theme.removeEventListener("play", syncStateFromActive);
      theme.removeEventListener("pause", syncStateFromActive);
      theme.removeEventListener("ended", onThemeEnd);
      theme.pause();
      theme.src = "";

      swagat.removeEventListener("timeupdate", onSwagatTime);
      swagat.removeEventListener("loadedmetadata", onSwagatMeta);
      swagat.removeEventListener("durationchange", onSwagatMeta);
      swagat.removeEventListener("play", syncStateFromActive);
      swagat.removeEventListener("pause", syncStateFromActive);
      swagat.removeEventListener("ended", onSwagatEnd);
      swagat.pause();
      swagat.src = "";

      audiosRef.current = null;
    };
  }, []);

  const markStarted = useCallback(() => setHasStarted(true), []);

  const playFrom = useCallback(async (seconds?: number, track?: TrackId) => {
    const audios = audiosRef.current;
    if (!audios) return;
    const targetId = track ?? activeTrackRef.current;
    const otherId: TrackId = targetId === "theme" ? "swagat" : "theme";
    const target = audios[targetId];
    const other = audios[otherId];

    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }

    other.pause();
    other.volume = 0;

    activeTrackRef.current = targetId;
    setActiveTrack(targetId);
    setHasStarted(true);

    target.volume = volumeRef.current;
    target.muted = isMutedRef.current;
    if (Number.isFinite(target.duration) && target.duration > 0) {
      setDuration(target.duration);
    }
    if (typeof seconds === "number" && Number.isFinite(seconds)) {
      const max = target.duration && Number.isFinite(target.duration) ? target.duration : 120;
      target.currentTime = Math.max(0, Math.min(seconds, max));
      setCurrentTime(target.currentTime);
    }
    try {
      await target.play();
      isPlayingRef.current = true;
      setIsPlaying(true);
    } catch {
      isPlayingRef.current = false;
      setIsPlaying(false);
    }
  }, []);

  const switchTrack = useCallback(async (nextId: TrackId) => {
    const audios = audiosRef.current;
    if (!audios || activeTrackRef.current === nextId) return;

    const prevId = activeTrackRef.current;
    const fromAudio = audios[prevId];
    const toAudio = audios[nextId];

    activeTrackRef.current = nextId;
    setActiveTrack(nextId);
    // Always jump to Diljit's entry if Swagat hasn't started past it yet
    if (nextId === "swagat" && toAudio.currentTime < TRACKS.swagat.startAt) {
      toAudio.currentTime = TRACKS.swagat.startAt;
    }
    setCurrentTime(toAudio.currentTime);
    if (Number.isFinite(toAudio.duration) && toAudio.duration > 0) {
      setDuration(toAudio.duration);
    }

    if (!isPlayingRef.current) {
      fromAudio.pause();
      fromAudio.volume = 0;
      toAudio.volume = volumeRef.current;
      return;
    }

    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }

    toAudio.muted = isMutedRef.current;
    toAudio.volume = 0;
    try {
      await toAudio.play();
    } catch {
      return;
    }

    const startVolFrom = fromAudio.volume;
    const targetVol = volumeRef.current;
    const t0 = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / CROSSFADE_MS);
      fromAudio.volume = Math.max(0, startVolFrom * (1 - p));
      toAudio.volume = Math.min(targetVol, targetVol * p);
      if (p < 1 && activeTrackRef.current === nextId && isPlayingRef.current) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fromAudio.pause();
        fromAudio.volume = 0;
        toAudio.volume = volumeRef.current;
        fadeRafRef.current = null;
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }, []);

  const togglePlay = useCallback(async () => {
    const audios = audiosRef.current;
    if (!audios) return;
    const cur = audios[activeTrackRef.current];
    if (!cur.paused) {
      if (fadeRafRef.current) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
      audios.theme.pause();
      audios.swagat.pause();
      isPlayingRef.current = false;
      setIsPlaying(false);
      return;
    }
    const startAt =
      activeTrackRef.current === "swagat" && cur.currentTime < TRACKS.swagat.startAt
        ? TRACKS.swagat.startAt
        : !hasStarted && activeTrackRef.current === "theme" && cur.currentTime < 1
          ? HERO_SYNC_TIME
          : undefined;
    await playFrom(startAt, activeTrackRef.current);
  }, [hasStarted, playFrom]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    volumeRef.current = clamped;
    setVolumeState(clamped);
    const audios = audiosRef.current;
    if (audios) {
      const cur = audios[activeTrackRef.current];
      cur.volume = clamped;
      if (clamped > 0 && isMutedRef.current) {
        isMutedRef.current = false;
        audios.theme.muted = false;
        audios.swagat.muted = false;
        setIsMuted(false);
      }
    }
  }, []);

  const toggleMute = useCallback(() => {
    const audios = audiosRef.current;
    if (!audios) return;
    const next = !isMutedRef.current;
    isMutedRef.current = next;
    audios.theme.muted = next;
    audios.swagat.muted = next;
    setIsMuted(next);
  }, []);

  const seek = useCallback((seconds: number) => {
    const audios = audiosRef.current;
    if (!audios) return;
    const cur = audios[activeTrackRef.current];
    const max = cur.duration && Number.isFinite(cur.duration) ? cur.duration : 120;
    const target = Math.max(0, Math.min(seconds, max));
    cur.currentTime = target;
    setCurrentTime(target);
  }, []);

  const isHookActive =
    activeTrack === "theme" &&
    isPlaying &&
    !isMuted &&
    ((currentTime >= 45.8 && currentTime <= 52.0) || (currentTime >= 57.6 && currentTime <= 63.8));

  const activeLyric =
    activeTrack === "theme" && isPlaying && !isMuted ? getLyricForTime(currentTime) : null;

  const value = useMemo<AudioCtx>(
    () => ({
      activeTrack,
      trackTitle: TRACKS[activeTrack].title,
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
      switchTrack,
      setVolume,
      toggleMute,
      seek,
      markStarted,
    }),
    [
      activeTrack,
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
      switchTrack,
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
