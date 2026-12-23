// Built using Hyperiux Vault: https://vault.hyperiux.com
// Adapted for this site: plain CSS instead of Tailwind, trailer video on the settled
// slide, display type from the KING trailer, and autoplay only while in view.
"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, SplitText } from "@/lib/motion";

/* Inline stand-in for @gsap/react's useGSAP (revertOnUpdate: false): one context for the
   component's life, the callback re-added when dependencies change, reverted on unmount. */
function useGSAP(
  callback: () => void | (() => void),
  options?: { dependencies?: unknown[]; scope?: { current: Element | null } },
) {
  const deps = options?.dependencies ?? [];
  const scope = options?.scope;
  const ctxRef = useRef<gsap.Context | null>(null);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  useLayoutEffect(() => {
    ctxRef.current = gsap.context(() => {}, scope?.current ?? undefined);
    return () => {
      ctxRef.current?.revert();
      ctxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (!ctxRef.current) return;
    cleanupRef.current?.();
    const ret = ctxRef.current.add(callback);
    cleanupRef.current = typeof ret === "function" ? ret : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

const STRIP_COUNT = 10;
const REVEAL_DURATION = 0.5;
const STRIP_STAGGER = 0.04;
const ZOOM_DURATION = 0.9;
const ZOOM_FROM = 1.2;
const AUTOPLAY_INTERVAL = 6500;
const PROGRESS_DURATION = 0.9;

export type Slide = { poster: string; clip?: string; title: string; chapter: string };
type Dir = "next" | "prev";

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

export default function ParallaxStripSlider({
  slides,
  label,
  autoplay = true,
}: {
  slides: Slide[];
  label?: string;
  autoplay?: boolean;
}) {
  const [current, setCurrent] = useState(0);
  const [incoming, setIncoming] = useState<number | null>(null);
  const [caption, setCaption] = useState(0);
  const [direction, setDirection] = useState<Dir>("next");
  const [inView, setInView] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const chapterRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const counterNumRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const stripsRef = useRef<HTMLDivElement[]>([]);
  const zoomRef = useRef<HTMLDivElement[]>([]);
  const isAnimating = useRef(false);
  const isFirstCaption = useRef(true);
  const splitRef = useRef<SplitText | null>(null);

  const cursorRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const isInside = useRef(false);
  const mouse = useRef({ x: 0, y: 0 });
  const pos = useRef({ x: 0, y: 0 });

  const total = slides.length;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.45 });
    io.observe(rootRef.current!);
    return () => io.disconnect();
  }, []);

  const goTo = useCallback(
    (next: number, d: Dir) => {
      if (isAnimating.current || next === current || total < 2) return;
      isAnimating.current = true;
      setDirection(d);
      setIncoming(next);
    },
    [current, total],
  );
  const onNext = useCallback(() => goTo((current + 1) % total, "next"), [current, total, goTo]);
  const onPrev = useCallback(() => goTo((current - 1 + total) % total, "prev"), [current, total, goTo]);

  useEffect(() => {
    if (!autoplay || !inView || total < 2 || reduced()) return;
    const id = window.setInterval(() => {
      if (!isAnimating.current) onNext();
    }, AUTOPLAY_INTERVAL);
    return () => window.clearInterval(id);
  }, [autoplay, inView, total, onNext]);

  /* every clip stays mounted and buffered; only the shown one plays, only while in view */
  const vids = useRef<(HTMLVideoElement | null)[]>([]);
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return;
      if (inView && (i === current || i === incoming)) {
        if (v.paused) v.play().catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }, [current, incoming, inView]);

  /* while the wipe runs, the strips paint the incoming clip's live frames */
  const canvases = useRef<HTMLCanvasElement[]>([]);
  const painting = useRef(0);
  const startPaint = useCallback((i: number) => {
    const v = vids.current[i];
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
    const paint = () => {
      if (v.readyState >= 2) {
        for (const c of canvases.current.slice(0, STRIP_COUNT)) {
          if (!c) continue;
          if (c.width !== v.videoWidth) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
          }
          c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
        }
        canvases.current.forEach((c) => c && c.classList.add("is-live"));
      }
      painting.current = requestAnimationFrame(paint);
    };
    cancelAnimationFrame(painting.current);
    paint();
  }, []);
  useEffect(() => () => cancelAnimationFrame(painting.current), []);

  /* wipe + zoom + progress */
  useGSAP(
    () => {
      if (incoming === null) return;
      const strips = stripsRef.current.slice(0, STRIP_COUNT).filter(Boolean);
      const zooms = zoomRef.current.slice(0, STRIP_COUNT).filter(Boolean);
      if (!strips.length) return;
      const prev = direction === "prev";
      if (slides[incoming].clip) startPaint(incoming);
      const settle = () => {
        cancelAnimationFrame(painting.current);
        setCaption(incoming);
        setCurrent(incoming);
        setIncoming(null);
        isAnimating.current = false;
      };
      if (reduced()) return settle();

      const tl = gsap.timeline({ onComplete: settle });
      tl.fromTo(
        prev ? [...strips].reverse() : strips,
        { clipPath: prev ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0%)", duration: REVEAL_DURATION, ease: "power3.out", stagger: STRIP_STAGGER },
        0,
      );
      tl.fromTo(zooms, { scale: ZOOM_FROM }, { scale: 1, duration: ZOOM_DURATION, ease: "power3.out" }, 0);
      if (progressRef.current)
        tl.to(progressRef.current, { scaleX: (incoming + 1) / total, duration: PROGRESS_DURATION, ease: "power3.inOut" }, 0);
      const out = [captionRef.current, titleRef.current, counterRef.current].filter(Boolean);
      tl.to(out, { autoAlpha: 0, y: -2, duration: 0.35, ease: "power2.in" }, 0.15);
      tl.add(() => setCaption(incoming), 0.5);
    },
    { dependencies: [incoming, direction, startPaint], scope: rootRef },
  );

  useLayoutEffect(() => {
    splitRef.current?.revert();
    splitRef.current = null;
  }, [caption]);

  /* incoming caption: title chars rise, chapter fades, counter number lifts */
  useGSAP(
    () => {
      if (isFirstCaption.current) {
        isFirstCaption.current = false;
        return;
      }
      if (!titleRef.current) return;
      gsap.set([captionRef.current, titleRef.current].filter(Boolean), { autoAlpha: 1, y: 0 });
      if (reduced()) {
        gsap.set([chapterRef.current, counterRef.current, counterNumRef.current].filter(Boolean), { autoAlpha: 1, y: 0, yPercent: 0 });
        return;
      }
      const split = new SplitText(titleRef.current, { type: "chars" });
      splitRef.current = split;
      const tl = gsap.timeline({
        onComplete: () => {
          split.revert();
          if (splitRef.current === split) splitRef.current = null;
        },
      });
      tl.from(split.chars, { yPercent: 100, duration: 0.6, ease: "power2.out", stagger: 0.03 }, 0);
      if (chapterRef.current) tl.fromTo(chapterRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0);
      if (counterRef.current) tl.fromTo(counterRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.45 }, 0);
      if (counterNumRef.current) tl.from(counterNumRef.current, { yPercent: 110, duration: 0.55, ease: "power3.out" }, 0);
    },
    { dependencies: [caption], scope: rootRef },
  );

  useGSAP(
    () => () => {
      splitRef.current?.revert();
      splitRef.current = null;
    },
    { scope: rootRef },
  );

  /* circular prev/next cursor: smooth follow, arrow flips with the half */
  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    const cursor = cursorRef.current!;
    const l1 = line1Ref.current!;
    const l2 = line2Ref.current!;
    gsap.set(cursor, { xPercent: -50, yPercent: -50, opacity: 0, scale: 0.6 });
    gsap.set(l1, { transformOrigin: "100% 50%", xPercent: -50, yPercent: -50, y: -1.5, rotation: 45, x: 4 });
    gsap.set(l2, { transformOrigin: "100% 50%", xPercent: -50, yPercent: -50, y: 1.5, rotation: -45, x: 4 });
    let side: "left" | "right" = "right";
    let raf = 0;

    const move = (e: MouseEvent) => {
      const { clientX: x, clientY: y } = e;
      mouse.current = { x, y };
      const rect = rootRef.current?.getBoundingClientRect();
      const out = !rect || x <= rect.left || y <= rect.top || x >= rect.right || y >= rect.bottom;
      const overUi = !!(e.target instanceof Element && e.target.closest("a, button"));
      if (out || overUi) {
        if (isInside.current) {
          isInside.current = false;
          gsap.to(cursor, { opacity: 0, scale: 0.6, duration: 0.25, ease: "power3.inOut" });
        }
        return;
      }
      if (!isInside.current) {
        pos.current = { x, y };
        gsap.to(cursor, { opacity: 1, scale: 1, duration: 0.25, ease: "power3.out" });
        isInside.current = true;
      }
      const next = x < rect.left + rect.width / 2 ? "left" : "right";
      if (next !== side) {
        side = next;
        const left = side === "left";
        gsap.to(l1, { rotation: left ? 135 : 45, x: left ? -4 : 4, duration: 0.35, ease: "power3.inOut" });
        gsap.to(l2, { rotation: left ? -135 : -45, x: left ? -4 : 4, duration: 0.35, ease: "power3.inOut" });
      }
    };
    const render = () => {
      pos.current.x += (mouse.current.x - pos.current.x) * 0.14;
      pos.current.y += (mouse.current.y - pos.current.y) * 0.14;
      gsap.set(cursor, { x: pos.current.x, y: pos.current.y });
      raf = requestAnimationFrame(render);
    };
    window.addEventListener("mousemove", move);
    render();
    return () => {
      window.removeEventListener("mousemove", move);
      cancelAnimationFrame(raf);
    };
  }, []);

  const strips = (slide: Slide) => {
    const w = 100 / STRIP_COUNT;
    return Array.from({ length: STRIP_COUNT }, (_, i) => (
      <div
        key={i}
        ref={(el) => {
          if (el) stripsRef.current[i] = el;
        }}
        className="pss__strip"
        style={{ left: `${i * w}%`, width: `${w}%`, marginLeft: i ? "-0.5px" : 0, paddingLeft: i ? "0.5px" : 0 }}
      >
        <div className="pss__stripimg" style={{ left: `-${i * 100}%`, width: `${STRIP_COUNT * 100}%` }}>
          <div
            ref={(el) => {
              if (el) zoomRef.current[i] = el;
            }}
            className="pss__zoom"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={slide.poster} alt="" draggable={false} />
            {slide.clip && (
              <canvas
                ref={(el) => {
                  if (el) canvases.current[i] = el;
                }}
                className="pss__live"
              />
            )}
          </div>
        </div>
      </div>
    ));
  };

  const active = slides[caption];

  return (
    <div ref={rootRef} className="pss" data-cursor-hide>
      <div className="pss__base">
        {slides.map((s, i) =>
          s.clip ? (
            <video
              key={s.clip}
              ref={(el) => {
                vids.current[i] = el;
              }}
              className={i === current ? "is-on" : undefined}
              src={s.clip}
              poster={s.poster}
              muted
              loop
              playsInline
              preload="auto"
              aria-hidden={i !== current}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={s.poster} className={i === current ? "is-on" : undefined} src={s.poster} alt={s.title} draggable={false} />
          ),
        )}
      </div>

      {incoming !== null && <div className="pss__layer">{strips(slides[incoming])}</div>}

      <div className="pss__shade" aria-hidden />

      {total > 1 && (
        <div
          className="pss__hit"
          role="button"
          aria-label="Next scene"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "Enter") onNext();
            if (e.key === "ArrowLeft") onPrev();
          }}
          onClick={(e) => {
            if (isAnimating.current) return;
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX < r.left + r.width / 2) onPrev();
            else onNext();
          }}
        />
      )}

      {/* top row (progress line, label, chapter) shown only when a label is given */}
      {label && (
        <>
          <div className="pss__progress">
            <div ref={progressRef} style={{ transform: `scaleX(${(caption + 1) / total})` }} />
          </div>
          <div ref={captionRef} className="pss__top">
            <span className="pss__label">{label}</span>
            <span ref={chapterRef} className="pss__chapter">
              {active.chapter}
            </span>
          </div>
        </>
      )}

      <div className="pss__bottom">
        <h3 ref={titleRef} className="pss__title">
          {active.title}
        </h3>
        <span ref={counterRef} className="pss__counter">
          <span className="pss__num">
            <span ref={counterNumRef}>{String(caption + 1).padStart(2, "0")}</span>
          </span>
          <span> / {String(total).padStart(2, "0")}</span>
        </span>
      </div>

      <div ref={cursorRef} className="pss__cursor" aria-hidden>
        <div>
          <span ref={line1Ref} />
          <span ref={line2Ref} />
        </div>
      </div>
    </div>
  );
}
