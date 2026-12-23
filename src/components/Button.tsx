"use client";

import { useRef } from "react";
import { scramble } from "@/lib/motion";

type Props = {
  href: string;
  children: string;
  variant?: "blood" | "ghost";
  icon?: "arrow" | "play" | "down";
  external?: boolean;
};

/* Chamfered, magnetic, with a blood fill that sweeps in and a decoding label. */
export default function Button({ href, children, variant = "blood", icon = "arrow", external }: Props) {
  const txt = useRef<HTMLSpanElement>(null);
  return (
    <a
      className={`kbtn kbtn--${variant}`}
      href={href}
      data-magnetic
      onPointerEnter={() => txt.current && scramble(txt.current, children, 0.45)}
      {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      <span className="kbtn__fill" aria-hidden />
      <span className="kbtn__txt" ref={txt}>
        {children}
      </span>
      <i className="kbtn__ico" aria-hidden>
        {icon === "play" ? (
          <svg viewBox="0 0 12 12">
            <path d="M3 1.5v9l7.5-4.5z" />
          </svg>
        ) : (
          <svg viewBox="0 0 12 12" style={icon === "down" ? { transform: "rotate(90deg)" } : undefined}>
            <path d="M1 6h9M6.5 2.5 10 6l-3.5 3.5" fill="none" strokeWidth="1.4" />
          </svg>
        )}
      </i>
    </a>
  );
}
