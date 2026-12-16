import type { DesignProject } from '../types/portfolio';
import { assetUrl } from '../utils/assetPath';

export const DESIGN_PROJECTS: DesignProject[] = [
  {
    slug: 'kora-botanicals',
    index: '01',
    title: 'KORA Atelier',
    subtitle: 'Monolithic Packaging & Brand Identity System',
    category: 'Brand Identity',
    year: '2026',
    client: 'KORA Fine Fragrance House',
    role: 'Lead Brand Designer & Art Director',
    deliverables: ['Visual Identity', 'Structural Packaging', 'Typography System', 'Editorial Lookbook'],
    coverImage: assetUrl('images/design/design-kora.avif'),
    summary:
      'A tactile charcoal-and-oxblood identity system for a botanical fragrance atelier rooted in restraint, shadow, and architectural form.',
    challenge:
      'The luxury scent space is saturated with bright minimalism and glossy gold clichés. KORA needed a physical and editorial presence that felt sculptural, quiet, and unmistakably collectible.',
    approach:
      'We engineered blind-debossed matte charcoal rigid cartons paired with hand-stamped burgundy wax seals and a custom hairline serif wordmark. Every touchpoint mirrors the slow reveal of raw spice and smoked cedar.',
    outcome:
      'Launched across flagship concept stores in Colombo and Singapore, selling out its inaugural numbered batch of 1,500 editions in six weeks.',
    metrics: [
      { label: 'First Edition Run', value: 'Sold Out / 6 Wks' },
      { label: 'Packaging SKUs', value: '14 Formats' },
      { label: 'Retail Partners', value: '09 Boutiques' },
    ],
    plates: [
      {
        src: assetUrl('images/design/design-kora.avif'),
        caption: 'FIG 01 — Matte charcoal rigid packaging with blind debossing and oxblood seal.',
        aspect: 'wide',
      },
      {
        src: assetUrl('images/design/design-monolith.avif'),
        caption: 'FIG 02 — Tactile monograph lookbook printed on uncoated charcoal cotton stock.',
        aspect: 'wide',
      },
    ],
  },
  {
    slug: 'velour-digital-system',
    index: '02',
    title: 'Velour OS',
    subtitle: 'Dark-Mode Editorial Platform & Design System',
    category: 'UI/UX',
    year: '2026',
    client: 'Velour Cultural Archive',
    role: 'Product Designer & Design Systems Lead',
    deliverables: ['Design System', 'Web Interface', 'Motion Choreography', 'Interactive Prototype'],
    coverImage: assetUrl('images/design/design-velour.avif'),
    summary:
      'A precision Swiss-grid digital platform designed for curating contemporary architecture, film, and photographic archives without visual clutter.',
    challenge:
      'High-resolution photography and long-form essays often clash with noisy navigation chrome. Velour required an interface that recedes behind the artwork while retaining clinical engineering precision.',
    approach:
      'Constructed a token-driven dark interface built on a 12-column hairline grid, monospace metadata bars, and restrained burgundy state indicators that guide focus without competing with curated plates.',
    outcome:
      'Increased average archival session depth by 2.4× and became the foundation for three subsequent digital exhibition microsites.',
    metrics: [
      { label: 'Session Duration', value: '+140%' },
      { label: 'UI Components', value: '68 Tokens' },
      { label: 'Core Web Vitals', value: '99 / 100' },
    ],
    plates: [
      {
        src: assetUrl('images/design/design-velour.avif'),
        caption: 'FIG 01 — Desktop archival interface with calibrated charcoal contrast and Swiss grid telemetry.',
        aspect: 'wide',
      },
      {
        src: assetUrl('images/design/design-atelier.avif'),
        caption: 'FIG 02 — Physical-to-digital brand continuity across gallery signage.',
        aspect: 'wide',
      },
    ],
  },
  {
    slug: 'monolith-press',
    index: '03',
    title: 'Monolith Press',
    subtitle: 'Exhibition Monograph & Graphic Architecture',
    category: 'Visual Direction',
    year: '2025',
    client: 'Colombo Architecture Biennial',
    role: 'Editorial & Graphic Designer',
    deliverables: ['Monograph Book Design', 'Exhibition Posters', 'Typographic Grid', 'Print Production'],
    coverImage: assetUrl('images/design/design-monolith.avif'),
    summary:
      'A 240-page architectural monograph and poster series translating brutalist shadow play into geometric print typography.',
    challenge:
      'Unify 32 international architects and photographers into a cohesive print artifact that feels as weighty and structural as concrete itself.',
    approach:
      'Developed an asymmetric Swiss typographic spine accented with spot burgundy Pantone ink on heavy uncoated dark paper, creating dramatic ink-on-shadow contrast across spreads.',
    outcome:
      'Featured in three international print design annuals and reprinted for a second collector run of 2,000 copies.',
    metrics: [
      { label: 'Print Pages', value: '240 pp' },
      { label: 'Edition Runs', value: '2 Pressings' },
      { label: 'Exhibition Posters', value: '06 Series' },
    ],
    plates: [
      {
        src: assetUrl('images/design/design-monolith.avif'),
        caption: 'FIG 01 — Hardcover monograph spread and spot-burgundy exhibition poster.',
        aspect: 'wide',
      },
      {
        src: assetUrl('images/design/design-kora.avif'),
        caption: 'FIG 02 — Tactile material palette and blind-impression print tests.',
        aspect: 'wide',
      },
    ],
  },
  {
    slug: 'atelier-nocturne',
    index: '04',
    title: 'Nocturne Gallery',
    subtitle: 'Spatial Wayfinding & Environmental Identity',
    category: 'Brand Identity',
    year: '2025',
    client: 'Nocturne Contemporary Space',
    role: 'Environmental Brand Designer',
    deliverables: ['Spatial Wayfinding', 'Anodized Signage', 'Identity Guidelines', 'Lighting Direction'],
    coverImage: assetUrl('images/design/design-atelier.avif'),
    summary:
      'Minimal anodized aluminum wayfinding and atmospheric lighting cues crafted for a private darkroom photography gallery.',
    challenge:
      'Wayfinding inside a low-lit gallery must remain effortless to read without spilling glare onto framed silver-gelatin prints.',
    approach:
      'Paired bead-blasted matte black aluminum plaques with laser-etched typography and concealed 2700K burgundy-tinted perimeter wash lighting.',
    outcome:
      'Seamless visitor orientation across 8,000 sq ft of exhibition corridors while preserving dark-adapted viewing conditions.',
    metrics: [
      { label: 'Gallery Footprint', value: '8,000 sq ft' },
      { label: 'Signage Modules', value: '28 Custom' },
      { label: 'Opening Attendance', value: '4,200+' },
    ],
    plates: [
      {
        src: assetUrl('images/design/design-atelier.avif'),
        caption: 'FIG 01 — Anodized black aluminum plaque with hairline engraving against raw concrete.',
        aspect: 'wide',
      },
      {
        src: assetUrl('images/design/design-velour.avif'),
        caption: 'FIG 02 — Companion digital archive built for gallery collectors.',
        aspect: 'wide',
      },
    ],
  },
];
