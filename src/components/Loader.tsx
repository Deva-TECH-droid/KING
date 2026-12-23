"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { HERO_SYNC_TIME, useAudio } from "./AudioProvider";
import { burnAway, warmBurn } from "./burn";

/*
 * 1. Black. The official KING lettering (cut from the trailer's title card) ignites at centre.
 * 2. Loading runs 000 → 100, and the real crown descends with it: it is out of focus and high at 0,
 *    and settles onto the word exactly as the counter reaches 100.
 * 3. At 100 a gold glint passes over the crown, and the frame catches fire at the heart of KING and
 *    burns away outward; the hero is revealed beneath.
 */
type Props = { onReveal: () => void; onDone: () => void };

const CROWN = "/media/v3/crown-real.png";
const KING = "/media/v3/king-card.png";
const ASSETS = [KING, CROWN, "/media/v3/hero-a.webp", "/media/v3/hero-b.webp"];
/* the shortest the count may take, so the descent always reads */
const MIN_LOAD = 3.8;

/* paint the current loader frame into a canvas so the fire burns the real thing */
function snapshot(root: HTMLElement) {
  const W = innerWidth;
  const H = innerHeight;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const c = document.createElement("canvas");
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const g = c.getContext("2d")!;
  g.scale(dpr, dpr);
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  const glow = root.querySelector(".ld__glow") as HTMLElement;
  const gr = glow.getBoundingClientRect();
  const go = parseFloat(getComputedStyle(glow).opacity) || 0;
  if (go > 0) {
    g.save();
    g.globalAlpha = go;
    g.translate(gr.left + gr.width / 2, gr.top + gr.height / 2);
    g.scale(gr.width / 2, gr.height / 2);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    rg.addColorStop(0, "rgba(208,18,27,0.13)");
    rg.addColorStop(0.55, "rgba(122,10,16,0.05)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  for (const sel of [".ld__king", ".ld__crown"]) {
    const img = root.querySelector(sel) as HTMLImageElement;
    const r = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    g.save();
    g.globalAlpha = parseFloat(cs.opacity) || 0;
    g.filter = cs.filter && cs.filter !== "none" ? cs.filter : "none";
    g.drawImage(img, r.left, r.top, r.width, r.height);
    g.restore();
  }
  return c;
}

export default function Loader({ onReveal, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const { playFrom, markStarted, isPlaying } = useAudio();
  const isPlayingRef = useRef(isPlaying);
  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);
  const [readyToEnter, setReadyToEnter] = useState(false);
  const enteredRef = useRef(false);
  const igniteRef = useRef<(() => void) | null>(null);
  const cb = useRef({ onReveal, onDone });
  useEffect(() => {
    cb.current = { onReveal, onDone };
  }, [onReveal, onDone]);

  const enterExperience = useCallback(
    (withSound: boolean) => {
      if (enteredRef.current || !igniteRef.current) return;
      enteredRef.current = true;
      if (withSound) {
        if (!isPlayingRef.current) {
          void playFrom(HERO_SYNC_TIME, "theme");
        }
      } else {
        markStarted();
      }
      const el = root.current;
      if (el) {
        gsap.to(el.querySelectorAll(".ld__ui, .ld__halo, .ld__embers, .ld__enter"), {
          autoAlpha: 0,
          duration: 0.25,
          ease: "power2.in",
        });
      }
      igniteRef.current();
    },
    [markStarted, playFrom],
  );

  useEffect(() => {
    if (!readyToEnter) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        enterExperience(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [readyToEnter, enterExperience]);

  useEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const imgs = ASSETS.map((s) => {
      const i = new Image();
      i.src = s;
      return i;
    });

    const wrap = q(".ld__crownwrap")[0] as HTMLElement;
    const crown = q(".ld__crown")[0] as HTMLElement;
    const halo = q(".ld__halo")[0] as HTMLElement;
    const num = q(".ld__num")[0] as HTMLElement;
    const big = q(".ld__big b")[0] as HTMLElement;
    const fill = q(".ld__fill")[0] as HTMLElement;
    const spark = q(".ld__spark")[0] as HTMLElement;
    const setY = gsap.quickSetter(wrap, "yPercent");
    const setR = gsap.quickSetter(wrap, "rotation", "deg");
    gsap.set(wrap, { yPercent: -230 });
    gsap.set(crown, { opacity: 0, visibility: "inherit" });
    gsap.set(q(".ld__glint"), { autoAlpha: 0 });

    let speed = 1;
    let stopBurn: (() => void) | null = null;
    let t0 = 0;
    let p = 0;
    let shownPct = -1;
    let warmed = false;

    const ignite = () => {
      const k = (q(".ld__king")[0] as HTMLElement).getBoundingClientRect();
      stopBurn = burnAway({
        paper: snapshot(el),
        ox: (k.left + k.width / 2) / innerWidth,
        oy: (k.top + k.height * 0.52) / innerHeight,
        ms: 3400,
        heatMs: 40,
        onShown: () => {
          el.style.opacity = "0";
          el.style.visibility = "hidden";
        },
        onOpen: () => cb.current.onReveal(),
        onEnd: () => cb.current.onDone(),
      });
    };
    igniteRef.current = ignite;

    /* crown and counter follow the load: high and blurred at 000, seated at 100 */
    const tick = () => {
      if (!t0) t0 = gsap.ticker.time;
      const loaded = imgs.filter((i) => i.complete && i.naturalWidth > 0).length / imgs.length;
      const timeP = Math.min(1, ((gsap.ticker.time - t0) * speed) / MIN_LOAD);
      const target = Math.min(timeP, loaded >= 1 ? 1 : 0.15 + loaded * 0.75);
      /* ease toward the load, but never slower than a steady floor, so the last few % don't crawl */
      const dt = Math.min(0.05, gsap.ticker.deltaRatio() / 60);
      p = Math.min(target, p + Math.max((target - p) * 0.09, 0.32 * dt * speed));
      if (!warmed && p > 0.6) {
        warmed = true;
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        warmBurn(Math.round(innerWidth * dpr), Math.round(innerHeight * dpr));
      }

      const e = 1 - Math.pow(1 - p, 2.4); /* glides in, slows as it nears the word */
      setY(-230 * (1 - e));
      setR(Math.sin(gsap.ticker.time * 1.6) * 3.2 * (1 - e));
      const vis = Math.min(1, p / 0.35);
      crown.style.opacity = String(vis);
      crown.style.filter = `blur(${(9 * (1 - e)).toFixed(2)}px) brightness(${(0.45 + 0.55 * e).toFixed(3)}) drop-shadow(0 18px 26px rgba(0,0,0,.85))`;
      halo.style.opacity = String(0.9 * e);

      const pct = Math.round(p * 100);
      if (pct !== shownPct) {
        shownPct = pct;
        const s = String(pct).padStart(3, "0");
        num.textContent = s;
        big.textContent = s;
      }
      fill.style.transform = `scaleX(${p})`;
      spark.style.left = `${p * 100}%`;

      if (p >= 1) {
        gsap.ticker.remove(tick);
        land();
      }
    };

    /* at 100 the crown settles, a gold glint passes over, and the Enter CTA invites the visitor */
    const land = () => {
      gsap.set(wrap, { yPercent: 0, rotation: 0 });
      crown.style.filter = "blur(0px) brightness(1) drop-shadow(0 18px 26px rgba(0,0,0,.85))";
      const tl = gsap.timeline({
        onComplete: () => setReadyToEnter(true),
      });
      tl.timeScale(speed);
      tl.to(wrap, { keyframes: { yPercent: [0, 1.6, 0] }, duration: 0.5, ease: "power2.out" }, 0)
        .to(wrap, { rotation: 0, duration: 0.4, ease: "power2.out" }, 0)
        .to(q(".ld__king"), { keyframes: { filter: ["brightness(1)", "brightness(1.4)", "brightness(1)"] }, duration: 0.9, ease: "power1.inOut" }, 0)
        .set(q(".ld__glint"), { autoAlpha: 1 }, 0.05)
        .fromTo(q(".ld__glint"), { backgroundPosition: "130% 0" }, { backgroundPosition: "-30% 0", duration: 0.9, ease: "power2.inOut" }, 0.05)
        .fromTo(q(".ld__spark"), { scale: 1 }, { scale: 3.5, autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0)
        .to(q(".ld__meter"), { autoAlpha: 0, y: -6, duration: 0.35, ease: "power2.in" }, 0.15);
    };

    /* a slow drift of embers, for life in the black */
    const embers = q(".ld__embers i");
    embers.forEach((m, i) => {
      const loop = () => {
        gsap.fromTo(
          m,
          { x: gsap.utils.random(-0.5, 0.5) * innerWidth * 0.7, y: innerHeight * gsap.utils.random(0.15, 0.55), autoAlpha: 0, scale: gsap.utils.random(0.4, 1.2) },
          {
            keyframes: { autoAlpha: [0, gsap.utils.random(0.4, 0.95), 0] },
            y: `-=${gsap.utils.random(140, 380)}`,
            x: `+=${gsap.utils.random(-60, 60)}`,
            duration: gsap.utils.random(4, 8),
            ease: "none",
            onComplete: loop,
          },
        );
      };
      gsap.delayedCall(i * 0.35, loop);
    });

    const intro = gsap.timeline({ delay: 0.2 });
    // Attempt starting the theme song's main line right at 0% loading
    void playFrom(HERO_SYNC_TIME, "theme");
    intro
      .fromTo(q(".ld__frame i"), { autoAlpha: 0, scale: 1.4 }, { autoAlpha: 1, scale: 1, stagger: 0.05, duration: 1, ease: "expo.out" }, 0)
      .fromTo(q(".ld__ui > *"), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, stagger: 0.06, duration: 0.9, ease: "power3.out" }, 0.1)
      /* KING ignites */
      .fromTo(q(".ld__flare"), { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 0.6, ease: "expo.out" }, 0.35)
      .to(q(".ld__flare"), { autoAlpha: 0.18, scaleY: 0.35, duration: 1.2, ease: "power2.out" }, 0.95)
      .fromTo(
        q(".ld__king"),
        { autoAlpha: 0, scale: 1.12, filter: "blur(18px) brightness(2.4)" },
        { autoAlpha: 1, scale: 1, filter: "blur(0px) brightness(1)", duration: 1.5, ease: "expo.out" },
        0.45,
      )
      .to(q(".ld__king"), { keyframes: { opacity: [1, 0.35, 1, 0.6, 1] }, duration: 0.35, ease: "none" }, 0.55)
      .fromTo(q(".ld__glow"), { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 1.6, ease: "expo.out" }, 0.45)
      .fromTo(q(".ld__meter"), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out" }, 0.9)
      /* loading, and the descent, begin */
      .call(() => gsap.ticker.add(tick), [], 1.0);

    const skip = () => {
      speed = 3;
      intro.timeScale(3);
    };
    window.addEventListener("keydown", skip);
    return () => {
      intro.kill();
      gsap.ticker.remove(tick);
      gsap.killTweensOf(embers);
      window.removeEventListener("keydown", skip);
      stopBurn?.();
    };
  }, [playFrom]);

  return (
    <div className="ld" ref={root} aria-label="Loading KING">
      <div className="ld__glow" />
      <span className="ld__flare" aria-hidden />
      <div className="ld__embers" aria-hidden>
        {Array.from({ length: 16 }, (_, i) => (
          <i key={i} />
        ))}
      </div>

      <div className="ld__comp">
        <div className="ld__crownwrap">
          <span className="ld__halo" aria-hidden />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ld__crown" src={CROWN} alt="" draggable={false} />
          <span className="ld__glint" aria-hidden />
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ld__king" src={KING} alt="" draggable={false} />

        <div className="ld__meter" aria-hidden>
          <span className="ld__mlabel">The crown descends</span>
          <span className="ld__track">
            <span className="ld__fill" />
            <span className="ld__spark" />
          </span>
          <span className="ld__mval">
            <b className="ld__num">000</b>
            <i>/100</i>
          </span>
        </div>

        <div className={`ld__enter${readyToEnter ? " is-ready" : ""}`}>
          <button
            type="button"
            className="ld__enterbtn"
            data-magnetic
            data-cursor="Enter"
            onClick={() => enterExperience(true)}
            disabled={!readyToEnter}
          >
            <span className="ld__enterglow" aria-hidden />
            <span className="ld__enterico" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span className="ld__entertxt">Enter Experience</span>
          </button>
          <button
            type="button"
            className="ld__silent"
            onClick={() => enterExperience(false)}
            disabled={!readyToEnter}
          >
            Enter without sound
          </button>
        </div>
      </div>

      <div className="ld__frame" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="ld__ui">
        <span className="ld__tl">
          <em>Red Chillies Entertainment</em> presents
        </span>
        <span className="ld__tr">
          A <em>Siddharth Anand</em> film
        </span>
        <span className="ld__bl">
          In cinemas <em>24.12.26</em>
        </span>
        <span className="ld__big" aria-live="polite">
          <b>000</b>
          <i>%</i>
        </span>
      </div>
    </div>
  );
}
