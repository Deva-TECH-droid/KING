"use client";

import { useEffect, useRef } from "react";
import { gsap, scramble } from "@/lib/motion";
import Button from "./Button";
import { KING_D, KING_VB } from "./kingPath";

const LINKS = [
  ["Scenes", "#scenes"],
  ["Tickets", "#deal"],
];

export default function Nav({ show }: { show: boolean }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!show) return;
    gsap.fromTo(
      root.current!.querySelectorAll(":scope > *"),
      { autoAlpha: 0, y: -14 },
      { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08, ease: "power3.out", delay: 0.9 },
    );
  }, [show]);

  return (
    <header className="nav" ref={root} style={{ visibility: show ? "visible" : "hidden" }}>
      <a href="#top" className="nav__logo" aria-label="KING — home" data-magnetic>
        <svg viewBox={KING_VB}>
          <path d={KING_D} fillRule="evenodd" />
        </svg>
      </a>
      <nav className="nav__links">
        {LINKS.map(([t, h], i) => (
          <a key={h} href={h} onPointerEnter={(e) => scramble(e.currentTarget.querySelector("span")!, t, 0.4)}>
            <em>0{i + 1}</em>
            <span>{t}</span>
          </a>
        ))}
      </nav>
      <Button href="https://in.bookmyshow.com/" external variant="ghost">
        Book tickets
      </Button>
    </header>
  );
}
