"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, reducedMotion } from "@/lib/motion";
import Button from "./Button";

/*
 * After the gallery: the King flicks a K♥ at the camera. On scroll the card lifts out of
 * the still, flies into the lens until it fills the screen, then pulls back, flips in 3D
 * and turns into a cinema ticket — the page's call to book.
 *
 * Card position in the source still (736×1308): centre (296, 646), 172 px wide, tilted −10°.
 */
const SRC = { w: 736, h: 1308, cx: 296, cy: 646, cardW: 172, tilt: -10 };

const RELEASE = new Date("2026-12-24T00:00:00+05:30").getTime();
const untilRelease = () => {
  const s = Math.max(0, Math.floor((RELEASE - Date.now()) / 1000));
  return [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60];
};

/* opening day as an all-day calendar event */
const ICS =
  "data:text/calendar;charset=utf-8," +
  encodeURIComponent(
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//KING fan concept//EN",
      "BEGIN:VEVENT",
      "UID:king-opening-24122026@fan-concept",
      "DTSTAMP:20261201T000000Z",
      "DTSTART;VALUE=DATE:20261224",
      "DTEND;VALUE=DATE:20261225",
      "SUMMARY:KING · in cinemas",
      "DESCRIPTION:Shah Rukh Khan in KING. Opening day.",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n"),
  );

const CREDITS: [string, string][] = [
  ["Starring", "Shah Rukh Khan"],
  ["Directed by", "Siddharth Anand"],
  ["Produced by", "Gauri Khan"],
  ["Studio", "Red Chillies Entertainment · Marflix"],
];

/* fixed ember layout so server and client markup match */
const EMBERS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37.7) % 100}%`,
  delay: `${-((i * 1.37) % 9).toFixed(2)}s`,
  dur: `${(7 + ((i * 2.3) % 6)).toFixed(2)}s`,
  size: `${2 + (i % 3)}px`,
}));

export default function CardDeal() {
  const root = useRef<HTMLElement>(null);
  const [torn, setTorn] = useState(false);
  const [left, setLeft] = useState<number[] | null>(null);

  useEffect(() => {
    const tick = () => setLeft(untilRelease());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  const drag = useRef<{ x: number; y: number; on: boolean; moved: boolean } | null>(null);

  /* tear the stub off along the perforation */
  const tear = useCallback((dx = 1, dy = 0.4) => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    if (el.dataset.torn) return;
    el.dataset.torn = "1";
    setTorn(true);
    gsap.set(q(".tr__full"), { autoAlpha: 0 });
    gsap.set(q(".tr__half"), { autoAlpha: 1 });
    const n = Math.hypot(dx, dy) || 1;
    gsap.to(q(".tr__stub"), {
      x: `+=${(dx / n) * 360}`,
      y: `+=${(dy / n) * 260 + 120}`,
      rotation: 26,
      autoAlpha: 0,
      duration: 1.1,
      ease: "power3.in",
    });
    gsap.to(q(".tr__main"), { x: -30, rotation: -2.5, duration: 0.5, ease: "back.out(2.5)" });
    gsap.to(q(".tr__main"), { x: 0, rotation: 0, duration: 1, delay: 0.5, ease: "elastic.out(1, 0.5)" });
    gsap.fromTo(q(".cd__cta"), { scale: 0.94 }, { scale: 1, duration: 0.9, delay: 0.5, ease: "elastic.out(1, 0.45)" });
  }, []);

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, on: true, moved: false };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d?.on || root.current?.dataset.torn) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.hypot(dx, dy) > 4) d.moved = true;
    const q = gsap.utils.selector(root.current!);
    /* the stub bends away from the perforation before it gives */
    gsap.set(q(".tr__full"), { autoAlpha: 0 });
    gsap.set(q(".tr__half"), { autoAlpha: 1 });
    gsap.set(q(".tr__stub"), { x: Math.max(0, dx) * 0.6, y: dy * 0.35, rotation: Math.max(0, dx) * 0.05 + dy * 0.02 });
    if (dx > 110 || Math.hypot(dx, dy) > 150) {
      d.on = false;
      tear(dx, dy);
    }
  };
  const onUp = () => {
    const d = drag.current;
    if (!d || root.current?.dataset.torn) return;
    drag.current = null;
    if (!d.moved) return tear();
    const q = gsap.utils.selector(root.current!);
    gsap.to(q(".tr__stub"), {
      x: 0,
      y: 0,
      rotation: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.5)",
      onComplete: () => {
        gsap.set(q(".tr__full"), { autoAlpha: 1 });
        gsap.set(q(".tr__half"), { autoAlpha: 0 });
      },
    });
  };

  useEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const stage = q(".cd__stage")[0] as HTMLElement;
    const photo = q(".cd__photo")[0] as HTMLElement;
    const card = q(".cd__card")[0] as HTMLElement;

    /* where the card sits in the still, relative to the stage centre */
    const start = () => {
      const s = stage.getBoundingClientRect();
      const p = photo.getBoundingClientRect();
      const k = p.width / SRC.w;
      return {
        x: p.left - s.left + SRC.cx * k - s.width / 2,
        y: p.top - s.top + SRC.cy * k - s.height / 2,
        scale: (SRC.cardW * k) / card.offsetWidth,
      };
    };
    const cover = () =>
      Math.max((1.18 * stage.clientWidth) / card.offsetWidth, (1.18 * stage.clientHeight) / card.offsetHeight);

    if (reducedMotion()) {
      gsap.set(card, { rotationY: 180, rotation: -90 });
      gsap.set(q(".cd__end > *"), { autoAlpha: 1 });
      gsap.set(q(".cd__intro, .cd__kn"), { autoAlpha: 0 });
      gsap.set(card, { autoAlpha: 0 });
      gsap.set(q(".cd__tear"), { autoAlpha: 1 });
      return;
    }

    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    /* I · the word: the King inside SRK. The camera flies through the stem of the R into the scene. */
    const svg = el.querySelector<SVGSVGElement>(".cd__kn svg")!;
    const word = el.querySelector<SVGTextElement>(".cd__kn-word")!;
    const aim = () => {
      try {
        const e = word.getExtentOfChar(1);
        const vb = svg.viewBox.baseVal;
        const r = svg.getBoundingClientRect();
        const k = Math.max(r.width / vb.width, r.height / vb.height);
        const ox = (r.width - vb.width * k) / 2;
        const oy = (r.height - vb.height * k) / 2;
        gsap.set(svg, { transformOrigin: `${ox + (e.x + e.width * 0.24) * k}px ${oy + (e.y + e.height * 0.52) * k}px` });
      } catch {
        gsap.set(svg, { transformOrigin: "44% 52%" });
      }
    };
    aim();
    ScrollTrigger.addEventListener("refreshInit", aim);
    gsap.set(q(".cd__intro"), { autoAlpha: 1 });
    gsap.set(q(".cd__intro > *"), { autoAlpha: 0, y: 30 });

    tl.fromTo(q(".cd__kn-art"), { scale: 1.12 }, { scale: 1, duration: 0.8 }, 0)
      .to(q(".cd__kn-kicker, .cd__kn-date"), { autoAlpha: 0, y: -16, duration: 0.4 }, 0.5)
      .to(q(".cd__kn-name"), { autoAlpha: 0, y: 16, letterSpacing: "1.2em", duration: 0.5 }, 0.5)
      .to(q(".cd__kn-frame"), { autoAlpha: 0, scale: 1.08, duration: 0.6 }, 0.55)
      .to(q(".cd__kn-bar--t"), { yPercent: -100, duration: 1.2, ease: "power2.in" }, 0.9)
      .to(q(".cd__kn-bar--b"), { yPercent: 100, duration: 1.2, ease: "power2.in" }, 0.9)
      .fromTo(q(".cd__flare"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, ease: "power2.in" }, 2.0)
      .to(q(".cd__flare"), { autoAlpha: 0, duration: 0.6, ease: "power2.out" }, 2.25)
      .to(svg, { scale: 42, duration: 1.9, ease: "power3.in" }, 0.6)
      .to(q(".cd__kn-line"), { autoAlpha: 0, duration: 0.5 }, 0.75)
      .fromTo(photo, { scale: 1.3, filter: "blur(6px) brightness(0.7)" }, { scale: 1, filter: "blur(0px) brightness(1)", duration: 1.9, ease: "power2.out" }, 1.1)
      .to(q(".cd__kn"), { autoAlpha: 0, duration: 0.45 }, 2.15)
      .to(q(".cd__intro > *"), { autoAlpha: 1, y: 0, stagger: 0.12, duration: 0.6, ease: "power2.out" }, 2.6)
      .fromTo(q(".cd__hint"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 }, 3);

    tl.fromTo(
      card,
      {
        x: () => start().x,
        y: () => start().y,
        scale: () => start().scale,
        rotation: SRC.tilt,
        rotationY: 0,
        rotationX: 0,
      },
      { x: 0, y: 0, scale: () => cover(), rotation: 4, rotationY: -12, rotationX: 8, duration: 3, ease: "power2.in" },
      4,
    )
      .to(photo, { scale: 1.08, filter: "blur(10px) brightness(0.45)", duration: 3, ease: "power1.in" }, 4)
      .to(q(".cd__intro"), { autoAlpha: 0, y: -30, duration: 1 }, 4)
      .to(q(".cd__hint"), { autoAlpha: 0, duration: 0.6 }, 4)
      /* hold: the card covers the lens */
      .to(card, { rotation: 0, rotationY: 0, rotationX: 0, duration: 1 }, 7)
      /* pull back, flip, turn landscape: the back is a ticket */
      .to(card, { scale: 1, rotationY: 180, rotation: -90, duration: 3, ease: "power3.inOut" }, 8)
      .to(photo, { autoAlpha: 0.18, duration: 3 }, 8)
      .to(q(".cd__glow"), { autoAlpha: 1, duration: 3 }, 8)
      .set(card, { autoAlpha: 0 }, 10.55)
      .set(q(".cd__tear"), { autoAlpha: 1 }, 10.55)
      .fromTo(q(".cd__fx"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6, stagger: 0.15, ease: "power1.out" }, 10.4)
      .fromTo(q(".cd__end > :not(.cd__fx)"), { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.25, ease: "power2.out" }, 10.6)
      .to({}, { duration: 0.8 });

    ScrollTrigger.refresh();
    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
      ScrollTrigger.removeEventListener("refreshInit", aim);
    };
  }, []);

  return (
    <section className="cd" id="deal" ref={root} aria-label="Book your seat">
      <div className="cd__stage">
        <div className="cd__bg" aria-hidden />
        <div className="cd__glow" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cd__photo" src="/media/v3/throw.webp" alt="The King flicks a king of hearts toward the camera" />

        <div className="cd__intro">
          <span className="cd__eyebrow">
            <i className="rec" /> The last card
          </span>
          <h2 className="cd__title">
            The King
            <br />
            deals.
          </h2>
          <p className="cd__sub">Catch it. It&apos;s your way in.</p>
        </div>
        {/* the opener: SRK, with the King inside the letters; scroll flies through the R into the scene */}
        <div className="cd__kn" aria-hidden>
          <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
            <defs>
              <mask id="cd-kn-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
                <rect width="1600" height="900" fill="#000" />
                <text className="cd__kn-word" x="800" y="470" textAnchor="middle" dominantBaseline="central" fill="#fff">
                  SRK
                </text>
              </mask>
              <linearGradient id="cd-kn-sheen" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff2dc" stopOpacity="0" />
                <stop offset="0.5" stopColor="#fff2dc" stopOpacity="0.35" />
                <stop offset="1" stopColor="#fff2dc" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cd-kn-tint" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#ff2b33" stopOpacity="0.05" />
                <stop offset="1" stopColor="#7a0a10" stopOpacity="0.55" />
              </linearGradient>
            </defs>
            <rect width="1600" height="900" fill="#050404" />
            <g mask="url(#cd-kn-mask)">
              <image
                className="cd__kn-art"
                href="/media/v3/throw.webp"
                x="0"
                y="-1240"
                width="1600"
                height="2843"
                preserveAspectRatio="xMidYMid slice"
              />
              <rect width="1600" height="900" fill="url(#cd-kn-tint)" />
              <rect className="cd__kn-sheen" x="-600" y="0" width="520" height="900" fill="url(#cd-kn-sheen)" />
            </g>
            <text className="cd__kn-word cd__kn-line" x="800" y="470" textAnchor="middle" dominantBaseline="central">
              SRK
            </text>
          </svg>
          <div className="cd__kn-vig" />
          <div className="cd__kn-frame">
            <i />
            <i />
            <i />
            <i />
          </div>
          <p className="cd__kn-kicker">
            <i className="rec" /> III · The deal
          </p>
          <p className="cd__kn-name">
            <span />
            Shah Rukh Khan
            <span />
          </p>
          <p className="cd__kn-date">In cinemas · 24.12.26</p>
          <div className="cd__kn-bar cd__kn-bar--t" />
          <div className="cd__kn-bar cd__kn-bar--b" />
        </div>
        <div className="cd__flare" aria-hidden />

        <span className="cd__hint">Scroll to catch the card</span>

        <div className="cd__card">
          <div className="cd__face">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/v3/card-front.webp" alt="" draggable={false} />
          </div>
          <div className="cd__back">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/v3/ticket-back.webp" alt="" draggable={false} />
          </div>
        </div>

        {/* the landed ticket, flat: tear the stub along the perforation */}
        <div className={`cd__tear${torn ? " is-torn" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="tr__full" src="/media/v3/ticket.webp" alt="KING cinema ticket — 24.12.26, admit one" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="tr__half tr__main" src="/media/v3/ticket-main.webp" alt="" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="tr__half tr__stub" src="/media/v3/ticket-stub.webp" alt="" draggable={false} />
          <button
            type="button"
            className="tr__grip"
            aria-label="Tear off the ticket stub"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && tear()}
          />
          <span className="tr__hint" aria-hidden>
            Tear here <i>›</i>
          </span>
        </div>

        <div className="cd__end">
          {/* atmosphere: a spotlight on the ticket, gold corner marks, drifting embers */}
          <div className="cd__fx cd__spot" aria-hidden />
          <div className="cd__fx cd__corners" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="cd__fx cd__embers" aria-hidden>
            {EMBERS.map((e, k) => (
              <i key={k} style={{ left: e.left, animationDelay: e.delay, animationDuration: e.dur, width: e.size, height: e.size }} />
            ))}
          </div>

          <span className="cd__eyebrow">
            <i className="rec" /> In cinemas worldwide
          </span>
          <h2 className="cd__endtitle">Take your seat.</h2>

          <div className="cd__side cd__side--l cd__panel">
            <div className="cd__phead">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/v3/mark-crown.png" alt="" />
              <span className="cd__lbl">Curtain rises in</span>
            </div>
            <div className="cd__count">
              {(["Days", "Hrs", "Min", "Sec"] as const).map((l, k) => (
                <div key={l} className="cd__unit">
                  <div className="cd__tile">
                    <b key={left ? left[k] : "x"} suppressHydrationWarning>
                      {left ? String(left[k]).padStart(2, "0") : "--"}
                    </b>
                  </div>
                  <span>{l}</span>
                </div>
              ))}
            </div>
            <p className="cd__note">
              <span>Opening day</span>
              <em>Thursday · 24.12.26</em>
            </p>
          </div>

          <div className="cd__side cd__side--r cd__panel cd__panel--stub">
            <div className="cd__phead">
              <span className="cd__lbl">On the bill</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/v3/mark-crown.png" alt="" />
            </div>
            <dl>
              {CREDITS.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <p className="cd__endsub">
            <span>Admit one</span>
            <i />
            <span>Seat K · 01</span>
            <i />
            <span>Thursday, 24 December 2026</span>
          </p>
          <div className="cd__cta">
            <Button href="https://in.bookmyshow.com/" external>
              Book tickets
            </Button>
            <a className="cd__cal" href={ICS} download="KING-opening-day.ics">
              <svg viewBox="0 0 16 16" aria-hidden>
                <rect x="2" y="3.5" width="12" height="10.5" rx="1.5" />
                <path d="M2 7h12M5.5 2v3M10.5 2v3" />
              </svg>
              Add to calendar
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
