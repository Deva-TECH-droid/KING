"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { useAudio } from "./AudioProvider";
import Button from "./Button";

/*
 * Poster hero. Smoke-grey stage (the portrait's own backdrop), the trailer's KING lettering across
 * the upper half, the red-eyed portrait rising from the bottom centre in front of it.
 * Only the essentials sit in the bottom corners; the sides stay empty.
 */
/* the eight gaze frames: the eye band of each is cross-faded over the base toward the cursor */
const GAZE = [
  { id: "r", a: 0 },
  { id: "dr", a: 45 },
  { id: "d", a: 90 },
  { id: "dl", a: 135 },
  { id: "l", a: 180 },
  { id: "ul", a: 225 },
  { id: "u", a: 270 },
  { id: "ur", a: 315 },
];

export default function Hero({ start }: { start: boolean }) {
  const root = useRef<HTMLElement>(null);
  const { isPlaying, isHookActive, activeLyric } = useAudio();

  useEffect(() => {
    if (!start) return;
    const el = root.current!;
    const q = gsap.utils.selector(el);

    const tl = gsap.timeline({ delay: 0.1 });
    tl.fromTo(q(".hero__bg"), { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 2.2, ease: "power2.out" }, 0)
      .fromTo(q(".hero__king"), { x: (i) => (i ? 90 : -90), autoAlpha: 0, filter: "blur(14px)" }, { x: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1.9, ease: "expo.out" }, 0.3)
      .fromTo(q(".hero__man"), { yPercent: 14, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 2, ease: "expo.out" }, 0.5)
      .fromTo(q(".hero__eyes"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: "power2.out" }, 1.4)
      .fromTo(q(".hero__fade"), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08, ease: "power3.out" }, 1.1);

    /* the red band breathes */
    const breathe = gsap.to(q(".hero__eyes"), { opacity: 0.55, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1, delay: 2.8 });

    /* depth: the word and the man drift against each other with the pointer */
    const kx = gsap.quickTo(q(".hero__kingrow")[0], "x", { duration: 1.2, ease: "power3.out" });
    const ky = gsap.quickTo(q(".hero__kingrow")[0], "y", { duration: 1.2, ease: "power3.out" });
    const mx = gsap.quickTo(q(".hero__man")[0], "x", { duration: 1.4, ease: "power3.out" });
    const my = gsap.quickTo(q(".hero__man")[0], "y", { duration: 1.4, ease: "power3.out" });
    /* eyes follow the cursor */
    const gazeEls = GAZE.map((g) => q(`[data-gaze="${g.id}"]`)[0] as HTMLElement);
    const gazeTo = gazeEls.map((g) => gsap.quickTo(g, "opacity", { duration: 0.35, ease: "power2.out" }));
    const look = (cx: number, cy: number) => {
      const r = q(".hero__base")[0].getBoundingClientRect();
      const ex = r.left + r.width * 0.5;
      const ey = r.top + r.height * 0.4;
      const dx = cx - ex;
      const dy = cy - ey;
      const m = Math.min(1, Math.hypot(dx, dy) / 220);
      const ang = Math.atan2(dy, dx);
      const w = GAZE.map((g) => Math.pow(Math.max(0, Math.cos(ang - (g.a * Math.PI) / 180)), 5));
      const sum = w.reduce((a, b) => a + b, 0) || 1;
      gazeTo.forEach((to, i) => to((w[i] / sum) * m));
    };
    const move = (e: PointerEvent) => {
      look(e.clientX, e.clientY);
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      kx(nx * -26);
      ky(ny * -12);
      mx(nx * 14);
      my(ny * 6);
    };
    window.addEventListener("pointermove", move);

    /* live countdown to 24 Dec 2026, 00:00 IST */
    const release = Date.UTC(2026, 11, 23, 18, 30);
    const clock = Object.fromEntries(["d", "h", "m", "s"].map((k) => [k, q(`[data-clock="${k}"]`)[0] as HTMLElement]));
    const tick = () => {
      let t = Math.max(0, Math.floor((release - Date.now()) / 1000));
      const v = { d: Math.floor(t / 86400), h: 0, m: 0, s: 0 };
      t %= 86400;
      v.h = Math.floor(t / 3600);
      v.m = Math.floor((t % 3600) / 60);
      v.s = t % 60;
      (Object.keys(v) as (keyof typeof v)[]).forEach((k) => (clock[k].textContent = String(v[k]).padStart(2, "0")));
    };
    tick();
    const clockId = window.setInterval(tick, 1000);

    const out = gsap
      .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } })
      .to(q(".hero__kingwrap"), { yPercent: -45, ease: "none" }, 0)
      .to(q(".hero__manwrap"), { yPercent: 10, scale: 1.06, ease: "none" }, 0)
      .to(q(".hero__veil"), { opacity: 1, ease: "none" }, 0)
      .to(q(".hero__meta, .hero__side, .hero__count"), { autoAlpha: 0, y: -20, ease: "none" }, 0);

    return () => {
      tl.kill();
      breathe.kill();
      window.removeEventListener("pointermove", move);
      window.clearInterval(clockId);
      out.scrollTrigger?.kill();
      out.kill();
    };
  }, [start]);

  return (
    <section
      className={`hero${isPlaying ? " is-playing" : ""}${isHookActive ? " is-hook" : ""}`}
      id="top"
      ref={root}
    >
      <div className="hero__bg" aria-hidden />
      <div className="hero__aura" aria-hidden />

      <div className="hero__manwrap">
        <div className="hero__man">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero__base" src="/media/v3/hero-portrait.webp" alt="Shah Rukh Khan as King" draggable={false} />
          {GAZE.map((g) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={g.id} className="hero__gaze" data-gaze={g.id} src={`/media/v3/gaze/${g.id}.webp`} alt="" draggable={false} />
          ))}
          <span className="hero__eyes" aria-hidden />
        </div>
      </div>

      <div className="hero__kingwrap">
        <h1 className="hero__kingrow" aria-label="KING">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero__king hero__king--l" src="/media/v3/king-ki.png" alt="" draggable={false} />
          <span className="hero__gap" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="hero__king hero__king--r" src="/media/v3/king-ng.png" alt="" draggable={false} />
        </h1>
      </div>

      <div className="hero__veil" aria-hidden />

      <div className={`hero__lyric${activeLyric ? " is-visible" : ""}`} aria-live="polite" aria-atomic="true">
        <span className="hero__lyric-dot" aria-hidden />
        <span className="hero__lyric-txt">{activeLyric ?? "They call him KING · We say SRK"}</span>
      </div>

      <aside className="hero__side hero__fade">
        <span className="hero__eyebrow">
          <i className="rec" /> Red Chillies Entertainment presents
        </span>
        <p className="hero__lede">
          <b>Shah Rukh Khan</b> is <b>King</b>.
          <br />A Siddharth Anand film.
        </p>
        <a className="hero__reel" href="#scenes" data-cursor="Watch">
          <span className="hero__reelvid">
            <video src="/media/v2/m-eye.mp4" poster="/media/v2/m-eye.webp" muted loop autoPlay playsInline />
            <i aria-hidden>
              <svg viewBox="0 0 12 12">
                <path d="M3 1.5v9l7.5-4.5z" />
              </svg>
            </i>
          </span>
          <span className="hero__reeltxt">
            <span className="hero__k">Trailer moments</span>
            <span className="hero__v">Ten frames from the official trailer</span>
          </span>
        </a>
      </aside>

      <aside className="hero__count hero__fade" aria-label="Countdown to release">
        <span className="hero__eyebrow">
          Countdown to release <i className="rec" />
        </span>
        <div className="hero__clock">
          {(["d", "h", "m", "s"] as const).map((k) => (
            <span key={k}>
              <b data-clock={k}>00</b>
              <em>{{ d: "Days", h: "Hours", m: "Mins", s: "Secs" }[k]}</em>
            </span>
          ))}
        </div>
        <span className="hero__day">In cinemas worldwide · Thursday, 24 December 2026</span>
        <div className="hero__cta">
          <Button href="https://in.bookmyshow.com/" external>
            Book tickets
          </Button>
        </div>
      </aside>
    </section>
  );
}
