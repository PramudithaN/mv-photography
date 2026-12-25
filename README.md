# Minindu Vithanage Portfolio

![React](https://img.shields.io/badge/React-19.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-2.120-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare_Workers-Live-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)

> Interactive portfolio and live CMS for Minindu Vithanage, showcasing brand design, photo manipulations, Southframe commercial photography, and personal editorial photography through a scroll-driven 3D optical experience.

---

## Live Site

- **Portfolio:** [https://mv-photography.pramudithanadun.workers.dev](https://mv-photography.pramudithanadun.workers.dev)
- **Design Archive:** [https://mv-photography.pramudithanadun.workers.dev/design](https://mv-photography.pramudithanadun.workers.dev/design)
- **Southframe Studio:** [https://mv-photography.pramudithanadun.workers.dev/photography/southframe](https://mv-photography.pramudithanadun.workers.dev/photography/southframe)
- **Personal Photography:** [https://mv-photography.pramudithanadun.workers.dev/photography/minindu](https://mv-photography.pramudithanadun.workers.dev/photography/minindu)
- **Studio Admin:** [https://mv-photography.pramudithanadun.workers.dev/admin](https://mv-photography.pramudithanadun.workers.dev/admin)

---

## About This Project

This portfolio brings three creative practices together under one Swiss-editorial visual system built around warm studio off-white (`#EFEEEB`), crisp white (`#FFFFFF`), deep studio crimson (`#8D0B14`), night black (`#0A0A0A` / `#0D0D0B`), and signature red accents (`#D12424`):

- **Visual Design:** Photo manipulations, flyers and posters, logos and identities, and full case studies.
- **Southframe Studio:** Commercial photography covering campaigns, products, architecture, and live events.
- **Minindu Vithanage Photography:** Personal archive of editorial portraiture, monochrome studies, and coastal light.

It runs as a React 19 single-page app hosted on Cloudflare Workers Static Assets, backed by a live Supabase database, authentication, and public media storage bucket (`portfolio-media`). When Supabase environment variables are omitted, the site falls back seamlessly to local mock data (`localStorage`).

---

## Features

- **New Year 2027:** A preview button is available before the celebration, which runs automatically from December 31, 2026 through January 7, 2027 in the visitor's local time. A gold typographic opening reveal leads into rising rockets, glowing spherical bursts, and falling embers. The non-blocking intro fades back to the portfolio; reduced-motion users see only the greeting card.
- **Interactive 3D Camera Scroll & Persistent Engine:** A live Three.js Poliphemus MKII camera model (Draco-compressed GLB) is cached in a persistent session engine (`getOrCreatePersistentEngine`) so it loads once with a wireframe-to-textured intro reveal and renders instantaneously when returning from other routes. Across scroll, it stays assembled in the Hero and Design (`#craft`) acts (featuring a visible Solid -> Wireframe -> Solid morph on the crimson canvas), dismantles and orbits behind overlays, and docks smoothly into the Footer.
- **Dynamic Mobile & Desktop Framing:** DOM-projected 3D stage calculation (`projectMobileStage` and `footerDock`) dynamically centers and scales the camera to fit any mobile screen size without overlapping UI controls, paired with a Hero liquid-glass lens on desktop and a calm viewfinder contact-sheet preview on mobile.
- **Editorial About Spread:** Full-bleed dark editorial layout with an edge-to-edge grayscale-to-color portrait, translucent frosted glass panel revealing the dismantled 3D camera behind it, masked kinetic typography reveals, numbered discipline index, and live portfolio counters.
- **Visual Archive & Clients Strip:** Dual opposing sideways-scrolling marquees (photography and design works) with smooth auto-scroll and user drag/scroll support, featured showcase cards, and a Supabase-managed clients and collaborators strip supporting uploaded logos.
- **Responsive Design & Photography Grids:** Seamless 3 to 4 column desktop contact sheets and masonry (`desktopCols` column buckets with `SmoothImage` `decode()` and progressive batching to prevent reflow stutter), transitioning on mobile into clean Instagram-style multi-column grids with `2px` black dividers.
- **Albums & EXIF Lightbox:** Strict album-scoped photo viewing, dynamic category filters derived from actual photos, preloading frames with centered spinners, and full-screen EXIF metadata inspection.
- **Live Supabase Admin CMS (`/admin`):** Non-technical-friendly authenticated console with plain-language section/gear fields, Lenis-safe scrollable album lists (`data-lenis-prevent`), 2-step photography album uploads with dual WebP optimization, organized design work categories with color swatches, and case studies with a styled 16:9 cover uploader.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | [React 19.1](https://react.dev/) |
| Language | [TypeScript 5.8](https://www.typescriptlang.org/) |
| Build Tool | [Vite 6.3](https://vite.dev/) |
| Styling | [Tailwind CSS 4.1](https://tailwindcss.com/) |
| 3D Rendering | [Three.js 0.187](https://threejs.org/) |
| Backend & Storage | [Supabase JS 2.120](https://supabase.com/) (Postgres, Auth, Storage) |
| Routing | [React Router DOM 7.6](https://reactrouter.com/) |
| Smooth Scrolling | [Lenis 1.3](https://lenis.darkroom.engineering/) |
| Motion | [Anime.js 4.0](https://animejs.com/) |
| Metadata | [exifr 7.1](https://github.com/MikeKovarik/exifr) |
| Icons | [Lucide React 0.511](https://lucide.dev/) |
| Deployment | [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) |

---

## Prerequisites

- [Bun](https://bun.sh/) (recommended, matches `bun.lock` and npm scripts) or [Node.js](https://nodejs.org/) v18 or higher
- [Git](https://git-scm.com/)
- A [Supabase](https://supabase.com/) project (optional, required only for live CMS persistence and media uploads)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/PramudithaN/mv-photography.git
cd minindu-vithanage-portfolio
```

### 2. Install dependencies

```bash
bun install
```

### 3. Set up environment variables

Copy `.env.example` to `.env` and fill in your Supabase project credentials (leave blank to run in local mock mode):

```env
VITE_SUPABASE_URL=Your Supabase project URL
VITE_SUPABASE_ANON_KEY=Your Supabase publishable/anon key
```

To initialize the database schema, Row-Level Security policies, and the public `portfolio-media` storage bucket, run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor.

### 4. Start the development server

```bash
bun run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Starts the Vite development server |
| `bun run build` | Type-checks with `tsc -b` and builds production assets into `dist/` |
| `bun run preview` | Serves the production build locally for inspection |
| `bun run typecheck` | Runs TypeScript type-checking (`tsc --noEmit`) without emitting files |

---

## Deployment

Production builds are configured for **Cloudflare Workers Static Assets** via `wrangler.jsonc` (`directory: "./dist"`, `not_found_handling: "single-page-application"`).

When deploying in Cloudflare:
- **Build command:** `bun run build`
- **Build output directory:** `dist`
- **Environment variables:** Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Settings > Build > Variables and secrets**

---

## Project Structure

```
minindu-vithanage-portfolio/
├── public/                    # Static assets served from root
│   ├── draco/                 # Draco 3D mesh decoder files (WASM & JS)
│   ├── images/                # Bundled default photography and design artwork
│   └── models/                # Compressed Poliphemus MKII 3D camera GLB
├── src/
│   ├── components/
│   │   ├── home/              # Unified 3D camera stage, Visual Archive, Skillset band
│   │   ├── layout/            # Navigation bar, footer, and page shells
│   │   ├── photography/       # Photo gallery grid/albums views & EXIF lightbox
│   │   └── ui/                # Viewfinder cursor, loaders, and shared UI primitives
│   ├── context/               # PortfolioContext (Supabase live sync + local fallback)
│   ├── data/                  # Default studio content, camera parts, clients, gear
│   ├── hooks/                 # Custom React hooks (Lenis smooth scrolling)
│   ├── lib/                   # Supabase client, UUID helpers, and media upload utility
│   ├── pages/                 # Home, Design Works, Case Study, Photo Divisions, Admin
│   ├── styles/                # Theme tokens and editorial color variables
│   ├── types/                 # Shared TypeScript interfaces
│   └── utils/                 # Image WebP compression, palette extractor, upload queue
├── supabase/
│   └── schema.sql             # Database tables, RLS policies, and storage bucket setup
├── .env.example               # Example environment variable keys
├── package.json               # Project dependencies and scripts
├── vite.config.ts             # Vite build configuration (base '/')
└── wrangler.jsonc             # Cloudflare Workers Static Assets configuration
```

---

## License and Notice

All rights reserved. This repository and its source code, design assets, and photography are proprietary and are not licensed for copying, redistribution, or reuse without explicit permission.

---

## Connect with Me

- **GitHub:** [github.com/PramudithaN](https://github.com/PramudithaN)
- **LinkedIn:** [linkedin.com/in/pramuditha-nadun-612b1b204](https://linkedin.com/in/pramuditha-nadun-612b1b204)
- **Email:** pramudithanadun@gmail.com

---

*Developed with ❤️ by Pramuditha Nadun.*
