<a id="top"></a>

<!-- VIDEO PLAYER: GitHub editor mein public/readme/reel.mp4 ko drag karke is line ke neeche chhodo -->

<p align="center">
  <a href="https://www.youtube.com/results?search_query=KING+official+trailer+Red+Chillies+Entertainment">
    <img src="public/readme/trailer.jpg" alt="Watch the KING trailer on YouTube" width="100%">
  </a><br>
  <b>▶ Click to watch the trailer on YouTube</b>
</p>

<p align="center">
  <img src="public/readme/hero.gif" alt="Animated reel of five scenes from the KING trailer" width="100%">
</p>

<p align="center">
  <img src="public/readme/banner.jpg" alt="KING: red-eyed portrait of Shah Rukh Khan in front of blood-red lettering" width="100%">
</p>

<h3 align="center">A cinematic, scroll-driven fan experience for Siddharth Anand’s <em>KING</em></h3>
<p align="center">In cinemas <b>Thursday, 24 December 2026</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-20232a?style=for-the-badge&logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/GSAP-3-0ae448?style=for-the-badge&logo=greensock&logoColor=black" alt="GSAP 3">
  <img src="https://img.shields.io/badge/WebGL-burn_shader-990000?style=for-the-badge&logo=webgl" alt="WebGL">
</p>

<p align="center">
  <a href="#-the-experience">Experience</a> ·
  <a href="#-scene-reel">Scene reel</a> ·
  <a href="#-how-to-play">How to play</a> ·
  <a href="#-run-it">Run it</a> ·
  <a href="#-under-the-hood">Under the hood</a>
</p>

---

## 👑 The experience

```mermaid
flowchart LR
    A["🔥 Loader<br>crown descends"] --> B["👁️ Hero<br>eyes follow you"]
    B --> C["🎞️ Scenes<br>strip slider"]
    C --> D["🃏 The Deal<br>card to ticket"]
    D --> E["📌 Footer<br>torn poster"]
```

<table>
  <tr>
    <td width="30%" align="center"><img src="public/media/v3/crown-real.png" alt="Jewelled crown" width="160"></td>
    <td><h3>The crown descends</h3>The KING title ignites and the crown lowers as assets load. At 100% the frame burns away through a WebGL shader.</td>
  </tr>
  <tr>
    <td align="center"><img src="public/media/v3/card-front.webp" alt="King of hearts playing card" width="160"></td>
    <td><h3>The King deals</h3>Scroll flies through the R in a giant <b>SRK</b>. A card is thrown at the lens, flips in 3D and becomes a ticket.</td>
  </tr>
</table>

<p align="center">
  <img src="public/media/v3/ticket.webp" alt="KING fan concept cinema ticket, admit one, 24.12.26" width="520"><br>
  <sub>Drag the stub to tear it off (on the live site).</sub>
</p>

## 🎬 Scene reel

Five moments from the trailer. **Click any clip** for the full-quality MP4.

<table>
  <tr>
    <td width="50%" align="center"><a href="public/media/v2/m-anil.mp4"><img src="public/readme/anil.gif" alt="The bald menace"></a><br><b>01 · The bald menace</b></td>
    <td width="50%" align="center"><a href="public/media/v2/m-trident.mp4"><img src="public/readme/trident.gif" alt="The crimson trident"></a><br><b>02 · The crimson trident</b></td>
  </tr>
  <tr>
    <td align="center"><a href="public/media/v2/m-inferno.mp4"><img src="public/readme/inferno.gif" alt="Ride through hell"></a><br><b>03 · Ride through hell</b></td>
    <td align="center"><a href="public/media/v2/m-abyss.mp4"><img src="public/readme/abyss.gif" alt="From the abyss"></a><br><b>04 · From the abyss</b></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><a href="public/media/v2/m-eye.mp4"><img src="public/readme/eye.gif" alt="One look" width="50%"></a><br><b>05 · One look</b></td>
  </tr>
</table>

## 🕹 How to play

<details>
<summary><b>Spoilers: every interaction on the page</b></summary>
<br>

| Where | Try this | What happens |
| --- | --- | --- |
| Loader | Press any key | The intro speeds up |
| Hero | Move your cursor | The eyes follow it |
| Scenes | Click left or right, or use <kbd>←</kbd> <kbd>→</kbd> | Previous or next scene |
| The Deal | Scroll slowly | The card flies, flips and lands |
| Ticket | Drag or click the stub, or press <kbd>Enter</kbd> | It tears off |
| Ticket | **Add to calendar** | Downloads an `.ics` for opening day |
| Footer | Click the pin | Tears a new edge |

</details>

## 🚀 Run it

You need **Node.js 20.9 or newer**.

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

## 🔧 Under the hood

| Tool | Job |
| --- | --- |
| [Next.js](https://nextjs.org) (App Router) | Framework |
| [GSAP](https://gsap.com) ScrollTrigger + SplitText | Animation |
| [Lenis](https://lenis.darkroom.engineering) | Smooth scrolling |
| Raw WebGL | Burn-away transition |
| Plain CSS | Styling |

<details>
<summary><b>Project structure</b></summary>

```text
src/
├── app/                 layout, page, globals.css
├── components/
│   ├── Experience.tsx   loading phases and smooth scroll
│   ├── Loader.tsx       crown descent
│   ├── burn.ts          WebGL burn shader
│   ├── Hero.tsx         gaze tracking and countdown
│   ├── Gallery.tsx      scene list
│   ├── CardDeal.tsx     card, ticket and tear
│   ├── Finale.tsx       footer setup
│   └── ui/              strip slider, pushpin footer
└── lib/motion.ts        GSAP setup and text scramble
public/media/            images and clips
public/readme/             README artwork
```

</details>

## 🙌 Credits

- README by **Devansh Upadhyay**
- ***KING***, a film by director **Siddharth Anand**
- Starring **Shah Rukh Khan**, the King

> [!IMPORTANT]
> **Fan concept.** Not affiliated with Red Chillies Entertainment, Marflix or the makers of KING. Footage and stills © their respective owners. Shared for learning and inspiration. Please don’t use the film’s media commercially.

<p align="center">
  <img src="public/readme/footer.svg" alt="README crafted by Devansh Upadhyay. Thanks for visiting." width="100%">
</p>

<p align="center"><a href="#top">⬆ Back to the top</a></p>
