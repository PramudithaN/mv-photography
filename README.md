# Minindu Vithanage Portfolio

![React](https://img.shields.io/badge/React-19.1-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.3-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-0.187-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Live-222222?style=for-the-badge&logo=githubpages&logoColor=white)

> Official portfolio website for Minindu Vithanage, showcasing brand design, UI/UX systems, Southframe commercial photography, and personal editorial photography through an interactive 3D optical experience.

---

## Live Demo

- Portfolio: [https://pramudithan.github.io/mv-photography/](https://pramudithan.github.io/mv-photography/)
- Design Archive: [https://pramudithan.github.io/mv-photography/design](https://pramudithan.github.io/mv-photography/design)
- Southframe Studio: [https://pramudithan.github.io/mv-photography/photography/southframe](https://pramudithan.github.io/mv-photography/photography/southframe)
- Personal Photography: [https://pramudithan.github.io/mv-photography/photography/minindu](https://pramudithan.github.io/mv-photography/photography/minindu)

---

## What This Project Is

This portfolio serves as a unified digital showcase for Minindu Vithanage, a visual designer and photographer based in Galle and Colombo, Sri Lanka. It brings three distinct creative practices together under one cohesive Swiss-editorial identity:

- **Visual Design:** Brand identity systems, packaging, UI/UX platforms, photo manipulations, flyers, posters, and logos.
- **Southframe Studio:** Dedicated commercial photography division focused on campaigns, products, architecture, and live events.
- **Minindu Vithanage Photography:** Personal archive featuring editorial portraiture, monochrome street studies, and fine-art frames.

The site is designed for prospective clients, collaborators, and studios to explore finished work, review creative case studies, inspect photographic metadata, and send commission inquiries directly.

---

## Key Highlights

- **Interactive 3D Camera Scroll:** A live Three.js medium-format camera model remains integrated across the homepage, transitioning through curated angles, a white CAD wireframe morph inside the Design Direction band, and an 11-part exploded disassembly view.
- **Editorial Visual System:** Built around warm studio off-white (`#EFEEEB`), stone (`#E2DFD9`), crisp white (`#FFFFFF`), deep studio red (`#8D0B14`), night black (`#0D0D0B`), and signature crimson accents (`#D12424`) with sharp rectilinear geometry.
- **Selected Projects Accordion:** Expandable project rows presenting key metadata and preview imagery with direct links to full case studies.
- **Full-Width Photography Galleries:** Both Southframe and Minindu Vithanage Photography feature edge-to-edge seamless photo walls alongside an alternative Albums view and a full-screen EXIF lightbox inspector.
- **Organized Design Archive:** Filterable visual moodboards separating Photo Manipulations, Flyers and Posters, and Logos and Identities, paired with dedicated Case Study pages.
- **Optical Interaction Details:** Rotating concentric lens-ring loader, live 3D autofocus viewfinder loading indicator, frosted translucent viewfinder cursor, back-to-top navigation, and responsive touch support for mobile devices.

---

## How It Is Built

The application is engineered as a fast, single-page React and TypeScript web app bundled with Vite and styled with Tailwind CSS.

- **3D Graphics and Motion:** The Poliphemus MKII camera model is loaded via Three.js with Draco compression and driven by real-time DOM section tracking, ensuring camera angles, wireframe transitions, and exploded parts stay synchronized across desktop and mobile viewports. Smooth scrolling and micro-interactions are powered by Lenis and Anime.js.
- **Responsive Experience:** Every layout, gallery wall, lightbox, and touch gesture is tuned for both desktop displays and mobile touch screens.
- **Content Architecture:** Structured datasets power the galleries, moodboards, case studies, and contact information, with an integrated studio management layer designed to connect directly to Supabase.
- **Automated Deployment:** Production builds are compiled and published automatically to GitHub Pages via GitHub Actions.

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
| Deployment | [GitHub Pages](https://pages.github.com/) via GitHub Actions |

---

## License and Notice

All rights reserved. This repository and its source code, design assets, and photography are proprietary and are not licensed for copying, redistribution, or reuse without explicit permission.

---

## Connect with Me

- **GitHub:** [github.com/PramudithaN](https://github.com/PramudithaN)
- **LinkedIn:** [linkedin.com/in/pramuditha-nadun-612b1b204](https://linkedin.com/in/pramuditha-nadun-612b1b204)
- **Email:** pramudithanadun@gmail.com

---

*Developed by Pramuditha Nadun.*
