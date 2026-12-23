# KING — fan concept site

A cinematic, scroll-driven landing page for Siddharth Anand's **KING**, starring Shah Rukh Khan (in cinemas 24 December 2026).

Built by [@buildwith.gautam](https://www.instagram.com/buildwith.gautam/).

> **Fan concept.** Not affiliated with Red Chillies Entertainment, Marflix or the makers of KING. Footage and stills © their respective owners. Shared for learning and inspiration — please don't use the film's media commercially.

## What's inside

| Section | What happens |
| --- | --- |
| **Loader** | The KING title ignites, the crown descends as assets load, and at 100% the frame burns away (WebGL shader). |
| **Hero** | Portrait whose eyes follow the cursor, split KING lettering. |
| **Scenes** | Parallax strip slider of five trailer clips. |
| **The Deal** | Giant **SRK** with the King inside the letters; scroll flies through the R into the scene, the card is thrown at the lens, flips in 3D and lands as a cinema ticket you can tear in two. Countdown, credits, add-to-calendar. |
| **Footer** | A torn poster pinned to the page — click the pin to rip a new edge. |

## Stack

- [Next.js](https://nextjs.org) (App Router) + React + TypeScript
- [GSAP](https://gsap.com) (ScrollTrigger, SplitText) for all motion
- [Lenis](https://lenis.darkroom.engineering) smooth scroll
- Plain CSS (`src/app/globals.css`), raw WebGL for the burn effect

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Structure

```
src/
  app/            layout, page, globals.css
  components/     Loader, Hero, Gallery, CardDeal, Finale, Nav, Cursor, Button
    burn.ts       WebGL burn-away shader used by the loader
    ui/           ParallaxStripSlider, pushpin-tear-footer
  lib/motion.ts   GSAP + Lenis setup
public/media/     only the images and clips the page uses
```
