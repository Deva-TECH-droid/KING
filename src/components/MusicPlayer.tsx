"use client";

import { useRef, useState } from "react";
import { useAudio } from "./AudioProvider";

function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export default function MusicPlayer({ show }: { show: boolean }) {
  const {
    activeTrack,
    trackTitle,
    isPlaying,
    isMuted,
    volume,
    currentTime,
    duration,
    isHookActive,
    togglePlay,
    switchTrack,
    toggleMute,
    setVolume,
    seek,
  } = useAudio();
  const [expanded, setExpanded] = useState(true);
  const trackRef = useRef<HTMLDivElement>(null);

  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const activeSound = isPlaying && !isMuted;

  const handleSeek = (clientX: number) => {
    const el = trackRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    seek(ratio * duration);
  };

  if (!show) return null;

  return (
    <aside
      className={`mplayer${activeSound ? " is-playing" : ""}${isHookActive ? " is-hook" : ""}${expanded ? " is-open" : ""}`}
      aria-label="KING Soundtrack Player"
    >
      <div className="mplayer__main">
        <button
          type="button"
          className="mplayer__play"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? "Pause soundtrack" : "Play soundtrack"}
          data-magnetic
          data-cursor={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <svg viewBox="0 0 16 16" aria-hidden>
              <rect x="3.5" y="2.5" width="3" height="11" rx="0.8" />
              <rect x="9.5" y="2.5" width="3" height="11" rx="0.8" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden>
              <path d="M4.2 2.4v11.2L13 8z" />
            </svg>
          )}
        </button>

        <div className="mplayer__info" onClick={() => setExpanded((v) => !v)}>
          <div className="mplayer__title-row">
            <div className={`mplayer__eq${activeSound ? " is-active" : ""}`} aria-hidden>
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <span className="mplayer__title">{trackTitle}</span>
          </div>
          <span className="mplayer__sub">
            {isHookActive
              ? "We say SRK"
              : activeTrack === "swagat" && isPlaying
                ? "Finale · Karo Swagat"
                : isPlaying
                  ? "Now playing"
                  : "Click to play soundtrack"}
          </span>
        </div>

        <div className="mplayer__actions">
          <button
            type="button"
            className="mplayer__mute"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute soundtrack" : "Mute soundtrack"}
            data-cursor={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted || volume === 0 ? (
              <svg viewBox="0 0 20 20" aria-hidden>
                <path d="M3 7.5h3.5L11 3.5v13L6.5 12.5H3z" fill="currentColor" />
                <path d="M14 7.5l4 5m0-5l-4 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" aria-hidden>
                <path d="M3 7.5h3.5L11 3.5v13L6.5 12.5H3z" fill="currentColor" />
                <path d="M14 6.5a5 5 0 0 1 0 7m2.4-9.2a8.2 8.2 0 0 1 0 11.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="mplayer__toggle"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Minimize player" : "Expand player"}
            aria-expanded={expanded}
          >
            <svg viewBox="0 0 16 16" aria-hidden>
              <path
                d={expanded ? "M4 6l4 4 4-4" : "M4 10l4-4 4 4"}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mplayer__drawer">
          <div className="mplayer__prog">
            <span className="mplayer__time">{formatTime(currentTime)}</span>
            <div
              ref={trackRef}
              className="mplayer__track"
              role="slider"
              tabIndex={0}
              aria-label="Song progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(duration)}
              aria-valuenow={Math.round(currentTime)}
              onClick={(e) => handleSeek(e.clientX)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") seek(currentTime + 5);
                if (e.key === "ArrowLeft") seek(currentTime - 5);
              }}
            >
              <span className="mplayer__fill" style={{ width: `${progress}%` }} />
              <span className="mplayer__thumb" style={{ left: `${progress}%` }} />
            </div>
            <span className="mplayer__time">{formatTime(duration)}</span>
          </div>

          <div className="mplayer__vol">
            <span className="mplayer__vol-label">Vol</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="mplayer__slider"
            />
          </div>

          <div className="mplayer__tracks" role="group" aria-label="Select soundtrack">
            <button
              type="button"
              className={`mplayer__trackbtn${activeTrack === "theme" ? " is-active" : ""}`}
              onClick={() => void switchTrack("theme")}
            >
              SRK Anthem
            </button>
            <button
              type="button"
              className={`mplayer__trackbtn${activeTrack === "swagat" ? " is-active" : ""}`}
              onClick={() => void switchTrack("swagat")}
            >
              Karo Swagat
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
