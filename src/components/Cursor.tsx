"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";

/*
 * Two-part cursor: a precise dot and a trailing ring that grows into a label
 * ("Burn through", "Play", …) over anything with data-cursor="…".
 * Elements with data-magnetic are pulled toward the pointer.
 */
export default function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (matchMedia("(pointer: coarse)").matches) return;
    const d = dot.current!;
    const r = ring.current!;
    const l = label.current!;
    document.documentElement.classList.add("has-cursor");
    const dx = gsap.quickTo(d, "x", { duration: 0.08 });
    const dy = gsap.quickTo(d, "y", { duration: 0.08 });
    const rx = gsap.quickTo(r, "x", { duration: 0.45, ease: "power3" });
    const ry = gsap.quickTo(r, "y", { duration: 0.45, ease: "power3" });
    let current = "";

    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
      const t = (e.target as HTMLElement).closest<HTMLElement>("[data-cursor]");
      const txt = t?.dataset.cursor ?? "";
      const link = !txt && (e.target as HTMLElement).closest("a,button");
      if (txt !== current) {
        current = txt;
        l.textContent = txt;
        r.classList.toggle("is-label", !!txt);
      }
      r.classList.toggle("is-link", !!link);
      /* components with their own cursor (the strip slider) hide this one */
      const off = !!(e.target as HTMLElement).closest("[data-cursor-hide]");
      d.classList.toggle("is-off", off);
      r.classList.toggle("is-off", off);
    };
    const down = () => gsap.to(r, { scale: 0.82, duration: 0.2 });
    const up = () => gsap.to(r, { scale: 1, duration: 0.4, ease: "back.out(3)" });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);

    /* magnetic buttons */
    const mags = Array.from(document.querySelectorAll<HTMLElement>("[data-magnetic]"));
    const offs = mags.map((m) => {
      const mm = (e: PointerEvent) => {
        const b = m.getBoundingClientRect();
        gsap.to(m, {
          x: (e.clientX - (b.left + b.width / 2)) * 0.28,
          y: (e.clientY - (b.top + b.height / 2)) * 0.35,
          duration: 0.5,
          ease: "power3",
        });
      };
      const ml = () => gsap.to(m, { x: 0, y: 0, duration: 0.8, ease: "elastic.out(1, 0.4)" });
      m.addEventListener("pointermove", mm);
      m.addEventListener("pointerleave", ml);
      return () => {
        m.removeEventListener("pointermove", mm);
        m.removeEventListener("pointerleave", ml);
      };
    });

    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      offs.forEach((o) => o());
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div className="cur-dot" ref={dot} aria-hidden />
      <div className="cur-ring" ref={ring} aria-hidden>
        <span ref={label} />
      </div>
    </>
  );
}
