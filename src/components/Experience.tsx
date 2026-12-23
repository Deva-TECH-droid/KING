"use client";

import { useCallback, useEffect, useState } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, scroller } from "@/lib/motion";
import { AudioProvider } from "./AudioProvider";
import Cursor from "./Cursor";
import Loader from "./Loader";
import MusicPlayer from "./MusicPlayer";
import Nav from "./Nav";
import Hero from "./Hero";
import Gallery from "./Gallery";
import CardDeal from "./CardDeal";
import Finale from "./Finale";

type Phase = "loading" | "revealing" | "ready";

export default function Experience() {
  const [phase, setPhase] = useState<Phase>("loading");
  const onReveal = useCallback(() => setPhase("revealing"), []);
  const onDone = useCallback(() => setPhase("ready"), []);

  useEffect(() => {
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const lenis = new Lenis({ lerp: 0.085, anchors: true, wheelMultiplier: 0.9 });
    scroller.lenis = lenis;
    lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, []);

  useEffect(() => {
    if (phase === "ready") {
      scroller.lenis?.start();
      ScrollTrigger.refresh();
    }
  }, [phase]);

  return (
    <AudioProvider>
      <Cursor />
      <div className="grain" aria-hidden />
      {phase !== "ready" && <Loader onReveal={onReveal} onDone={onDone} />}
      <Nav show={phase !== "loading"} />
      <MusicPlayer show={phase !== "loading"} />
      <main>
        <Hero start={phase !== "loading"} />
        <Gallery />
        <CardDeal />
        <Finale />
      </main>
    </AudioProvider>
  );
}
