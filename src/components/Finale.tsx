"use client";

import { useEffect, useRef } from "react";
import { useAudio } from "./AudioProvider";
import PushpinTearFooter from "./ui/pushpin-tear-footer";

const BOOK = "https://in.bookmyshow.com/";
const IG = "https://www.instagram.com/dev_ka_ansh0603/";

/*
 * The closing footer: a black bill, like the rest of the page, pinned with a blood-red pin and torn away
 * to show the clotted-red stock beneath, with the KING wordmark printed on it. Click the pin to rip a new edge.
 */
export default function Finale() {
  const root = useRef<HTMLElement>(null);
  const { switchTrack } = useAudio();

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        void switchTrack(entry.isIntersecting ? "swagat" : "theme");
      },
      { rootMargin: "140px 0px 0px 0px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [switchTrack]);

  return (
    <section className="fn" id="tickets" ref={root}>
      <PushpinTearFooter
        className="kfoot"
        brand="KING"
        name="a Siddharth Anand film"
        logoHref="#top"
        logo={
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/media/v3/mark-crown.png" alt="" className="kfoot__crown" />
        }
        sheet="#0e0808"
        paper="#6d0a10"
        backing="#2b1517"
        pinColor="#d0121b"
        sheetInk="#f1e9e4"
        paperInk="#f1e9e4"
        seed={24}
        email=""
        newsletter={null}
        status={{ label: "Now booking · in cinemas worldwide", href: BOOK }}
        mark="Opening · 24.12.26"
        timeZone="Asia/Kolkata"
        timeLabel="IST"
        socials={[{ icon: "ig", label: "Instagram · Devansh Upadhyay", href: IG }]}
        columns={[
          {
            title: "explore",
            links: [
              { label: "Scenes", href: "#scenes" },
              { label: "Take your seat", href: "#deal" },
              { label: "Back to the top", href: "#top" },
            ],
            cta: { label: "book.", href: BOOK },
          },
          {
            title: "credits",
            links: [{ label: "Shah Rukh Khan" }, { label: "Siddharth Anand" }, { label: "Red Chillies · Marflix" }],
            cta: { label: "seat.", href: "#deal" },
          },
        ]}
        chat={{ label: "book now", href: BOOK }}
        sideLinks={[
          { icon: "globe", label: "tickets", href: BOOK },
          { icon: "ig", label: "instagram", href: IG },
        ]}
        copyright="Footage © its owners"
        credit="Fan concept · not affiliated with Red Chillies, Marflix or the makers of KING"
        handle={{ label: "Devansh Upadhyay", href: IG }}
        fontSans="var(--f-body), system-ui, sans-serif"
      />
    </section>
  );
}
