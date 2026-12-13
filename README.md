# A little chocolate for you 🍫

A small interactive story: an envelope, a gift box, a chocolate to unwrap and bite, and a short handwritten note at the end. Mobile-first, no backend, no tracking.

## The five scenes

1. **Opening.** "Hey, you..." appears, then an envelope with a wax seal. *Open your surprise* breaks the seal, swings the flap open and slides the letter out.
2. **Gift.** A pink polka-dot box with a satin bow. Tapping it makes it shake, the bow untie, the lid lift away and a wrapped chocolate pop out with a puff of hearts.
3. **Unwrap.** Tapping the bar slides the paper sleeve off, then the foil curls down from the top with glints along the edge.
4. **Bite.** *Take a bite* scoops a toothy bite from the corner. The bar bounces, crumbs fall and hearts float up.
5. **Apology.** The background turns calmer and a taped note writes itself in, ending with the sign-off.

Scenes only move forward through their own interaction. There are no routes or skip controls. A row of hearts at the top shows progress.

## Sound and music

**Music.** An original slow piano lullaby in 3/4, composed for this project and synthesized live in the browser (`src/lib/music.ts`). It has a rocking broken-chord left hand, a simple melody, a warm pad and a soft room reverb. It starts only when she taps *Open your surprise*, fades in over about five seconds and loops gently, with quieter interludes between the melodies. For the final note it turns softer and warmer. It pauses when she switches away from the tab.

**Sound effects.** Each tap has its own soft effect, also synthesized (`src/lib/sound.ts`):
wax seal crack · paper swish · box rattle · satin ribbon · lid lift · pop with music-box chimes · sleeve slide · foil crinkle · chocolate crunch · pen scratching · a quiet closing chord.

There are no audio files and nothing loads from outside. The speaker button in the top-right corner mutes everything, and the choice is remembered. On iPhone, audio follows the ring/silent switch, so a phone on silent stays silent.

To change the tune, edit `CHORDS`, `MELODY_A` and `MELODY_B` (MIDI note numbers) or `BPM` at the top of `src/lib/music.ts`.

## Run it locally

Requires Node 20.19+ (or 22.12+).

```bash
npm install
npm run dev        # http://localhost:5173
```

To try it on your phone over the same Wi-Fi network, run `npm run dev -- --host` and open the "Network" URL it prints.

Production build:

```bash
npm run build      # type-checks, then outputs to dist/
npm run preview    # serves dist/ locally
```

## Deploy to Vercel

**From the dashboard (easiest):**

1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. On vercel.com choose **Add New → Project** and import the repository.
3. Vercel detects Vite automatically (build `npm run build`, output `dist`). Click **Deploy**.

**From the command line:**

```bash
npx vercel          # first time: answer the prompts, accept the detected Vite settings
npx vercel --prod   # publish to the production URL
```

`vercel.json` rewrites every path to `index.html`, so a shared link works even with something appended to the URL.

## Changing the words

| What | Where |
| --- | --- |
| Opening lines | `src/scenes/Opening.tsx` |
| Scene 3 and 4 lines, button text | `src/scenes/ChocolateStage.tsx` |
| The final note and sign-off | `src/scenes/Apology.tsx` (`PARAGRAPHS` at the top) |
| Wrapper label ("a little chocolate · for you") | `Sleeve` in `src/components/ChocolateBar.tsx` |
| Colours and fonts | `@theme` in `src/index.css` |

## How it's built

- **React 19 + Vite + TypeScript**, styled with **Tailwind CSS v4**, animated with **Framer Motion**.
- All visuals are hand-built SVG and CSS. There are no images or stock art:
  - the envelope flap is a real `rotateX` hinge, and its lining appears once it passes 90°;
  - the gift box is layered SVG, with the chocolate placed *between* the box's back and front so it rises out from inside;
  - the foil is a CSS gradient with an SVG specular-lighting crinkle texture, and peels with an animated `clip-path` plus a rolling curl;
  - the bite is an SVG mask (one scoop plus five "teeth"). A fresh mask id is used for each step because Safari won't repaint a mask whose contents change in place.
- Fonts (Fraunces and Caveat) are bundled through Fontsource, so nothing loads from outside services.
- Ambient stars, motes and hearts are plain CSS keyframes on `transform` and `opacity`, which keeps them cheap on phones.
- `prefers-reduced-motion` is respected: ambient motion stops, shakes, bounces and particle bursts are skipped, and the scene animations run shorter.

## Project structure

```
├── index.html
├── public/favicon.svg
├── src/
│   ├── main.tsx
│   ├── App.tsx                  scene state machine + transitions
│   ├── index.css                theme, grain, ambient keyframes
│   ├── components/
│   │   ├── Background.tsx       paper gradient, stars, motes, hearts, calm mood
│   │   ├── Progress.tsx         five-heart progress indicator
│   │   ├── SoftButton.tsx       the one button style
│   │   ├── SoundToggle.tsx      mute / unmute button
│   │   ├── Burst.tsx            one-shot heart/sparkle burst
│   │   ├── ChocolateBar.tsx     SVG bar, foil, sleeve, bite mask
│   │   └── shapes.tsx           heart + sparkle paths
│   ├── scenes/
│   │   ├── Opening.tsx          scene 1
│   │   ├── Gift.tsx             scene 2
│   │   ├── ChocolateStage.tsx   scenes 3 + 4 (shared stage, separate state)
│   │   └── Apology.tsx          scene 5
│   └── lib/                     scene list, music + sound synthesis, layout + random helpers
├── vercel.json
└── package.json
```
