# Minindu Vithanage Portfolio

![React](https://img.shields.io/badge/React-19.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-Runtime-000000?style=for-the-badge&logo=bun&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Deployed-222222?style=for-the-badge&logo=githubpages&logoColor=white)

> Interactive portfolio for Minindu Vithanage combining brand design, UI/UX, Southframe commercial photography, and personal editorial photography with live scroll-driven 3D camera choreography and a built-in Admin CMS.

---

## Live Demo

- Portfolio: [https://pramudithan.github.io/mv-photography/](https://pramudithan.github.io/mv-photography/)
- Design Archive: [https://pramudithan.github.io/mv-photography/design](https://pramudithan.github.io/mv-photography/design)
- Southframe Studio: [https://pramudithan.github.io/mv-photography/photography/southframe](https://pramudithan.github.io/mv-photography/photography/southframe)
- Personal Photography: [https://pramudithan.github.io/mv-photography/photography/minindu](https://pramudithan.github.io/mv-photography/photography/minindu)

---

## About This Project

This web application presents the multidisciplinary practice of Minindu Vithanage across visual design, commercial photography (Southframe), and personal editorial photography. It features a Swiss-editorial visual system built around warm studio off-white (`#EFEEEB`), pure white (`#FFFFFF`), deep night contrast (`#0D0D0B`), deep studio red (`#8D0B14`), and crimson accents (`#D12424`).

A live 3D Poliphemus MKII camera model stays mounted behind the homepage and responds continuously to DOM-measured section positions, rotating across curated angles, dissolving into a crisp white CAD wireframe inside the Design Direction band, and separating into 11 exploded components inside the Anatomy of the Practice showcase.

---

## Features

- **Unified 3D Camera Scroll:** Continuous Three.js GLB camera choreography locked directly to real section DOM bounds, with solid-to-wireframe morphing, 11-part disassembly, and interactive mouse and touch parallax.
- **Selected Projects Accordion:** Expandable project list with live metadata strips, preview thumbnails, and direct links to full case studies.
- **Dual Photography Divisions:** Dedicated galleries for Southframe (commercial, brand, architecture, events) and Minindu Vithanage Photography (portraits, monochrome, fine art), each offering both a full-width edge-to-edge Grid wall and an editorial Albums view.
- **EXIF Lightbox Inspector:** Full-screen darkroom inspection view with zoom, keyboard navigation, touch swipe support, and technical camera telemetry.
- **Organized Design Archive:** Separate visual moodboards for Photo Manipulations, Flyers and Posters, and Logos and Identities with instant category filtering, palette swatches, a full-screen inspector, and deep-dive Case Study pages.
- **Hidden Admin CMS (`/admin`):** Studio console for editing brand wordmark, author details, email, WhatsApp/phone, location, and social links, plus creating photography albums, setting cover photos, and bulk drag-and-drop image uploading with client-side canvas compression. Currently runs with `localStorage` mock persistence and ships with a ready-to-use Supabase schema.
- **Custom Optical UI:** Rotating concentric lens-ring preloader, live 3D autofocus viewfinder loader, translucent crimson-tinted viewfinder cursor, back-to-top control, and mobile-optimized touch interactions.
- **Automated Deployment:** GitHub Actions workflow builds with Bun and deploys to the `gh-pages` branch with SPA `404.html` routing fallback.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | [React 19.1](https://react.dev/) |
| Language | [TypeScript 5.8](https://www.typescriptlang.org/) |
| Build Tool | [Vite 6.3](https://vite.dev/) |
| Styling | [Tailwind CSS 4.1](https://tailwindcss.com/) |
| 3D Rendering | [Three.js 0.187](https://threejs.org/) |
| Routing | [React Router DOM 7.6](https://reactrouter.com/) |
| Smooth Scrolling | [Lenis 1.3](https://lenis.darkroom.engineering/) |
| Motion | [Anime.js 4.0](https://animejs.com/) |
| Icons | [Lucide React 0.511](https://lucide.dev/) |
| Package Manager / Runtime | [Bun](https://bun.sh/) |
| Deployment | [GitHub Pages](https://pages.github.com/) via GitHub Actions |

---

## Prerequisites

- [Bun](https://bun.sh/) (recommended) or [Node.js](https://nodejs.org/) v18 or higher
- [Git](https://git-scm.com/)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/PramudithaN/mv-photography.git
cd mv-photography
```

### 2. Install dependencies

```bash
bun install
```

### 3. Configure environment variables (optional)

By default, the site and `/admin` console run smoothly in local mock mode using `localStorage` with static fallback data. When connecting a live Supabase backend, copy `.env.example` to `.env`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Run `supabase/schema.sql` in your Supabase SQL Editor to create the tables, Row-Level Security policies, and `portfolio-media` storage bucket.

### 4. Start the development server

```bash
bun run dev
```

Open [http://localhost:5173/](http://localhost:5173/) in your browser.

---

## Admin Console (Mock Mode)

Navigate to `/admin` to manage site settings, social links, photography albums, design moodboards, and case studies.

- Demo Email: `admin@minindu.studio`
- Demo Password: `minindu2026`

Changes persist in browser `localStorage` and update the public pages immediately. Use the **Reset** button in the admin header to restore the default seeded data at any time.

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `bun run dev` | Start the local Vite development server |
| `bun run typecheck` | Run TypeScript type checking without emitting files |
| `bun run build` | Compile TypeScript and build the production bundle into `dist/` |
| `bun run preview` | Preview the built production bundle locally |

---

## Project Structure

```text
mv-photography/
├── .github/
│   └── workflows/
│       └── deploy.yml              # GitHub Actions build and gh-pages deployment
├── public/                         # Static images, Draco decoder, and 3D GLB model
├── src/
│   ├── components/
│   │   ├── home/                   # UnifiedCameraHome, SelectedProjectsSection, SkillsetBandSection
│   │   ├── layout/                 # Navbar and Footer
│   │   ├── photography/            # PhotoGalleryView (Grid & Albums) and ExifLightbox
│   │   └── ui/                     # ApertureLoader, BackToTopButton, SocialIcon, ViewfinderCursor
│   ├── context/
│   │   └── PortfolioContext.tsx    # Live CMS state with localStorage persistence
│   ├── data/                       # Seeded site info, camera parts, design, and photo datasets
│   ├── hooks/
│   │   └── useLenis.ts             # Lenis smooth-scroll hook
│   ├── pages/                      # Home, Design Archive, Case Study, Photography, and Admin pages
│   ├── styles/
│   │   └── theme.css               # Centralized color, typography, and spacing tokens
│   ├── types/
│   │   └── portfolio.ts            # Shared TypeScript interfaces
│   ├── utils/                      # assetPath, compressImage, and scrollToSection helpers
│   ├── App.tsx                     # Router shell and global UI composition
│   ├── index.css                   # Tailwind v4 theme definitions and shared utilities
│   └── main.tsx                    # Application entry point and font imports
├── supabase/
│   └── schema.sql                  # Ready-to-run Supabase tables, RLS, and storage policies
├── .env.example                    # Environment variable template for Supabase
├── index.html                      # HTML entry document and Google Fonts links
├── package.json                    # Scripts and dependencies
└── vite.config.ts                  # Vite configuration and GitHub Pages base path
```

---

## Deployment

Pushing to the `main` branch triggers `.github/workflows/deploy.yml`, which installs dependencies with Bun, builds the production bundle, copies `dist/index.html` to `dist/404.html` for client-side route handling, and publishes `./dist` to the `gh-pages` branch.

---

## Connect with Me

- **GitHub:** [github.com/PramudithaN](https://github.com/PramudithaN)
- **LinkedIn:** [linkedin.com/in/pramuditha-nadun-612b1b204](https://linkedin.com/in/pramuditha-nadun-612b1b204)
- **Email:** pramudithanadun@gmail.com

---

*Developed by Pramuditha Nadun.*
