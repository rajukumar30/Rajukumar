# Raju Kumar | Portfolio

Personal portfolio of **Raju Kumar, Java Backend Developer**, built with **Next.js (App Router), React 19 and TypeScript**.

Every word, number and colour on the site lives in two JSON files, so the content can be edited without touching any component. That also makes it ready for an admin panel (see the roadmap below).

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm start          # serve the production build
npm run typecheck  # TypeScript check
```

Requires Node.js 20 or newer.

## Where things live

```
src/
  data/
    site.json        ← ALL text content (hero, about, projects, experience, contact, footer…)
    theme.json       ← ALL colours (primary red, background, text, light/dark "paper" sections)
  app/
    layout.tsx       ← fonts, metadata, injects theme.json as CSS variables
    page.tsx         ← assembles the sections
    globals.css      ← styles (use CSS variables only; no hard-coded brand colours)
    api/content/     ← GET /api/content returns { site, theme } (foundation for the admin panel)
  components/        ← one component per section + the interactive pieces
  lib/
    content.ts       ← getSite() / getTheme(): the ONLY place content is read
    theme.ts         ← turns theme.json into CSS variables (validates colours)
  types.ts           ← TypeScript types for site.json and theme.json
public/images/raju.webp   ← portrait (change the path in site.json → brand.photo)
```

## Editing content

Open `src/data/site.json` and change the text. Examples:

- **Add a project:** add an object to `projects.items` (`art` picks the illustration: `performance`, `invoice`, `migration` or `microservices`).
- **Add a job or degree:** add an object to `experience.items`.
- **Change a process step:** edit `process.steps`.
- **Bold text:** wrap it in `**double asterisks**` (used in `about.intro`).
- **Contact details:** edit the `contact` block; the email, phone and LinkedIn links update everywhere.

## Changing colours

Open `src/data/theme.json`. Changing `colors.primary` re-colours the whole site (glow, buttons, stars, timeline, shadows, ID card), because every red-derived tint is computed from that one value with `color-mix()`. `paper.light` and `paper.dark` control the white "How I work" section in light and dark mode.

## What's interactive

| Piece | File |
|---|---|
| Intro: name fills white, screen shrinks into the red dot | `Preloader.tsx`, `Header.tsx` |
| Menu that opens from and closes into the red dot | `Header.tsx` |
| Play Reel with progress ring and captions | `Hero.tsx` |
| Swinging, draggable ID card | `Lanyard.tsx` |
| Scroll-linked process cards (animate in both directions) | `Process.tsx` |
| Count-up numbers, copy-email button, reveal-on-scroll | `CountUp.tsx`, `CopyButton.tsx`, `ScrollEffects.tsx` |

Visitors who prefer reduced motion get the page without the animations.

## Deploy

Push to GitHub and import the repo in [Vercel](https://vercel.com/new). No configuration is needed.

## Admin panel roadmap

The site is built so an admin panel is an addition, not a rewrite:

1. Store the contents of `site.json` / `theme.json` in a database (Postgres, MongoDB, Supabase…).
2. Change `getSite()` and `getTheme()` in `src/lib/content.ts` to read from it.
3. Add authentication (for example Auth.js) and a protected `/admin` route with forms for the fields in `src/types.ts`.
4. Add a `PUT` handler in `src/app/api/content/route.ts` that validates and saves changes, then calls `revalidatePath('/')`.
5. Uploads (portrait, project images): save to object storage and store the URL in `brand.photo`.

`src/lib/theme.ts` already validates colour values, so colours saved from an admin form cannot inject CSS.

## Notes

- Fonts (Outfit, Space Grotesk, Space Mono, Unbounded, Playfair Display, Caveat) load from Google Fonts via a `<link>` in `layout.tsx`. To self-host them, switch to `next/font`.
- The project illustrations are drawn in code (`Icons.tsx`). Replace them with screenshots whenever you have them by adding an `image` field to a project and rendering an `<Image>` in `Work.tsx`.
