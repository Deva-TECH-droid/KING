"use client";

import ParallaxStripSlider, { type Slide } from "./ui/ParallaxStripSlider";

/* Five of the trailer's most shared shots, full bleed. */
const SLIDES: Slide[] = [
  { poster: "/media/v2/m-anil.webp", clip: "/media/v2/m-anil.mp4", title: "The bald menace", chapter: "Scene 01 · Trailer 01:54" },
  { poster: "/media/v2/m-trident.webp", clip: "/media/v2/m-trident.mp4", title: "The crimson trident", chapter: "Scene 02 · Trailer 00:54" },
  { poster: "/media/v2/m-inferno.webp", clip: "/media/v2/m-inferno.mp4", title: "Ride through hell", chapter: "Scene 03 · Trailer 03:14" },
  { poster: "/media/v2/m-abyss.webp", clip: "/media/v2/m-abyss.mp4", title: "From the abyss", chapter: "Scene 04 · Trailer 02:48" },
  { poster: "/media/v2/m-eye.webp", clip: "/media/v2/m-eye.mp4", title: "One look", chapter: "Scene 05 · Trailer 03:32" },
];

export default function Gallery() {
  return (
    <section className="gal" id="scenes" aria-label="Trailer moments">
      <ParallaxStripSlider slides={SLIDES} />
    </section>
  );
}
