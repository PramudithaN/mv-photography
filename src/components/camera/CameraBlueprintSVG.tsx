import type { RefObject } from 'react';
import type { CameraLayerId } from '../../data/cameraParts';

interface CameraBlueprintSVGProps {
  svgRef: RefObject<SVGSVGElement | null>;
  activeLayer: CameraLayerId | null;
  onLayerHover: (layer: CameraLayerId | null) => void;
  onLayerSelect: (layer: CameraLayerId) => void;
}

const IRIS_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

// Helper to draw knurling ticks around an isometric cylinder rim
const KNURL_TICKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * 360) / 24;
  const rad = (angle * Math.PI) / 180;
  return {
    x1: Math.cos(rad) * 76,
    y1: Math.sin(rad) * 76,
    x2: Math.cos(rad) * 84,
    y2: Math.sin(rad) * 84,
  };
});

export function CameraBlueprintSVG({
  svgRef,
  activeLayer,
  onLayerHover,
  onLayerSelect,
}: CameraBlueprintSVGProps) {
  const layerClass = (id: CameraLayerId) =>
    `cam-layer-group cursor-pointer ${activeLayer === id ? 'is-highlighted' : ''}`;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 760"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full select-none overflow-visible"
      aria-label="Isometric technical blueprint of a mechanical camera that separates into seven parts on scroll"
      role="img"
    >
      <defs>
        {/* Subtle burgundy optical glow inside the lens core */}
        <radialGradient id="apertureCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent-bright)" stopOpacity="0.48" />
          <stop offset="55%" stopColor="var(--accent-primary)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
        </radialGradient>

        {/* Soft glow filter for burgundy laser strokes */}
        <filter id="burgundyGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* =====================================================================
          00. TECHNICAL CONSTRUCTION GUIDES & OPTICAL AXIS DATUM
         ===================================================================== */}
      <g id="cam-guides" className="pointer-events-none">
        {/* Primary isometric optical axis (rear-right to front-left) */}
        <line
          className="cam-guide-line"
          x1="935"
          y1="208"
          x2="175"
          y2="646"
          stroke="var(--accent-line)"
          strokeWidth="1"
          strokeDasharray="6 6"
          opacity="0.45"
        />
        {/* Vertical prism alignment axis */}
        <line
          className="cam-guide-line"
          x1="668"
          y1="62"
          x2="668"
          y2="640"
          stroke="var(--line-guide)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        {/* Isometric registration crosshairs */}
        <g stroke="var(--line-guide)" strokeWidth="0.9">
          <line x1="150" y1="646" x2="195" y2="646" />
          <line x1="175" y1="626" x2="175" y2="666" />
          <line x1="915" y1="208" x2="955" y2="208" />
          <line x1="935" y1="188" x2="935" y2="228" />
        </g>
        {/* Subtle technical axis ticks along the explosion path */}
        {[-2, -1, 0, 1, 2, 3].map((step) => {
          const px = 585 - step * 86.6;
          const py = 410 + step * 50;
          return (
            <circle
              key={step}
              cx={px}
              cy={py}
              r="2.2"
              fill="none"
              stroke="var(--accent-bright)"
              strokeWidth="1"
              opacity="0.4"
            />
          );
        })}
      </g>

      {/* Master Zoom Wrapper (used in Phase 4 aperture zoom transition) */}
      <g id="cam-master-rig">
        {/* ===================================================================
            LAYER 1: SENSOR / FILM BACKPLATE (#cam-backplate)
           =================================================================== */}
        <g
          id="cam-backplate"
          className={layerClass('cam-backplate')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-backplate')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-backplate')}
        >
          {/* Rear door outer slab with subtle dark opaque fill for crisp CAD depth */}
          <path
            className="cam-stroke"
            d="M 533 232 L 552 221 L 780 353 L 780 505 L 761 516 L 533 384 Z"
            fill="rgba(10, 10, 13, 0.78)"
            stroke="var(--line-primary)"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {/* Backplate inner edge bevel */}
          <path
            className="cam-stroke"
            d="M 533 232 L 761 364 L 761 516"
            stroke="var(--line-primary)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line
            className="cam-stroke"
            x1="761"
            y1="364"
            x2="780"
            y2="353"
            stroke="var(--line-secondary)"
            strokeWidth="1"
          />

          {/* Full-frame 36x24mm Sensor Gate Frame */}
          <polygon
            className="cam-stroke"
            points="580,288 712,364 712,456 580,380"
            fill="rgba(139, 30, 45, 0.08)"
            stroke="var(--accent-bright)"
            strokeWidth="1.3"
          />
          {/* Sensor silicon grid lines */}
          <line className="cam-stroke" x1="613" y1="307" x2="613" y2="399" stroke="var(--line-secondary)" strokeWidth="0.7" />
          <line className="cam-stroke" x1="646" y1="326" x2="646" y2="418" stroke="var(--line-secondary)" strokeWidth="0.7" />
          <line className="cam-stroke" x1="679" y1="345" x2="679" y2="437" stroke="var(--line-secondary)" strokeWidth="0.7" />
          <line className="cam-stroke" x1="580" y1="319" x2="712" y2="395" stroke="var(--line-secondary)" strokeWidth="0.7" />
          <line className="cam-stroke" x1="580" y1="350" x2="712" y2="426" stroke="var(--line-secondary)" strokeWidth="0.7" />

          {/* Film Sprocket Guides (top & bottom rail) */}
          {[0, 1, 2, 3, 4].map((i) => {
            const dx = i * 26;
            const dy = i * 15;
            return (
              <g key={i}>
                <polygon
                  className="cam-stroke"
                  points={`${586 + dx},${277 + dy} ${598 + dx},${284 + dy} ${598 + dx},${291 + dy} ${586 + dx},${284 + dy}`}
                  stroke="var(--line-secondary)"
                  strokeWidth="0.85"
                />
                <polygon
                  className="cam-stroke"
                  points={`${586 + dx},${391 + dy} ${598 + dx},${398 + dy} ${598 + dx},${405 + dy} ${586 + dx},${398 + dy}`}
                  stroke="var(--line-secondary)"
                  strokeWidth="0.85"
                />
              </g>
            );
          })}

          {/* Rear hinge barrel & focal plane mark */}
          <path
            className="cam-stroke"
            d="M 544 252 L 544 374"
            stroke="var(--line-secondary)"
            strokeWidth="1.2"
          />
          <circle
            className="cam-stroke"
            cx="738"
            cy="392"
            r="6"
            stroke="var(--accent-bright)"
            strokeWidth="1.1"
          />
          <line className="cam-stroke" x1="731" y1="392" x2="745" y2="392" stroke="var(--accent-bright)" strokeWidth="1" />
        </g>

        {/* ===================================================================
            LAYER 2: MAIN MACHINED CHASSIS (#cam-body)
           =================================================================== */}
        <g
          id="cam-body"
          className={layerClass('cam-body')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-body')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-body')}
        >
          {/* Outer 3D Isometric Camera Body Shell */}
          <path
            className="cam-stroke"
            d="M 471 268 L 533 232 L 761 364 L 761 516 L 699 552 L 471 420 Z"
            fill="rgba(10, 10, 13, 0.82)"
            stroke="var(--line-primary)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Top Plate & Right Grip Ridge Lines */}
          <path
            className="cam-stroke"
            d="M 471 268 L 699 400 L 761 364"
            stroke="var(--line-primary)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <line
            className="cam-stroke"
            x1="699"
            y1="400"
            x2="699"
            y2="552"
            stroke="var(--line-primary)"
            strokeWidth="1.4"
          />

          {/* Machined Top & Bottom Leatherette Split Seams */}
          <path
            className="cam-stroke"
            d="M 471 296 L 699 428 L 761 392"
            stroke="var(--line-secondary)"
            strokeWidth="1"
          />
          <path
            className="cam-stroke"
            d="M 471 396 L 699 528 L 761 492"
            stroke="var(--line-secondary)"
            strokeWidth="1"
          />

          {/* Ergonomic Front-Right Sculpted Grip Contour */}
          <path
            className="cam-stroke"
            d="M 656 376 C 642 386 642 404 642 422 L 642 508 C 642 518 648 525 656 529"
            stroke="var(--line-primary)"
            strokeWidth="1.2"
          />
          <path
            className="cam-stroke"
            d="M 672 390 L 672 526"
            stroke="var(--line-secondary)"
            strokeWidth="0.9"
            strokeDasharray="3 4"
          />

          {/* Strap Lugs (Left & Right shoulders) */}
          <path
            className="cam-stroke"
            d="M 471 294 L 458 287 L 458 308 L 471 315"
            stroke="var(--line-primary)"
            strokeWidth="1.15"
          />
          <path
            className="cam-stroke"
            d="M 761 392 L 774 400 L 774 420 L 761 413"
            stroke="var(--line-primary)"
            strokeWidth="1.15"
          />

          {/* Rangefinder Window & Self-Timer Lever on Front Plate */}
          <polygon
            className="cam-stroke"
            points="492,296 520,312 520,334 492,318"
            stroke="var(--line-primary)"
            strokeWidth="1.15"
          />
          <path
            className="cam-stroke"
            d="M 505 352 L 505 390 L 516 396"
            stroke="var(--line-secondary)"
            strokeWidth="1.1"
          />
          <circle className="cam-stroke" cx="505" cy="352" r="4.5" stroke="var(--line-primary)" strokeWidth="1" />

          {/* Signature Burgundy Studio Dot Badge (Leica-inspired accent) */}
          <circle
            className="cam-stroke"
            cx="676"
            cy="432"
            r="8.5"
            fill="var(--accent-primary)"
            stroke="var(--accent-bright)"
            strokeWidth="1.4"
            filter="url(#burgundyGlow)"
          />

          {/* Front Throat Circular Cutout Reference */}
          <g transform="translate(585, 410) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="78"
              stroke="var(--line-secondary)"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
          </g>
        </g>

        {/* ===================================================================
            LAYER 3: PENTAPRISM VIEWFINDER & MECHANICAL DIALS (#cam-topdeck)
           =================================================================== */}
        <g
          id="cam-topdeck"
          className={layerClass('cam-topdeck')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-topdeck')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-topdeck')}
        >
          {/* Pentaprism Gable Housing (aligned over optical center top plate) */}
          <path
            className="cam-stroke"
            d="M 556 292 L 580 242 L 626 216 L 676 245 L 676 292 L 642 342 L 556 292 Z"
            fill="rgba(10, 10, 13, 0.85)"
            stroke="var(--line-primary)"
            strokeWidth="1.45"
            strokeLinejoin="round"
          />
          {/* Prism Ridge & Facet Creases */}
          <path
            className="cam-stroke"
            d="M 580 242 L 634 273 L 642 342"
            stroke="var(--line-primary)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <line className="cam-stroke" x1="634" y1="273" x2="676" y2="245" stroke="var(--line-primary)" strokeWidth="1.25" />

          {/* Hot Shoe Bracket on Prism Crown */}
          <polygon
            className="cam-stroke"
            points="596,244 624,228 652,244 624,260"
            stroke="var(--line-secondary)"
            strokeWidth="1.05"
          />
          <circle className="cam-stroke" cx="624" cy="244" r="3" stroke="var(--accent-bright)" strokeWidth="1.1" />

          {/* Front Prism Engraving Window */}
          <polygon
            className="cam-stroke"
            points="575,286 620,312 620,324 575,298"
            stroke="var(--line-secondary)"
            strokeWidth="0.95"
          />

          {/* Left Shoulder: Film Rewind / ISO Dial */}
          <g transform="translate(524, 260)">
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="12"
              rx="22"
              ry="12.5"
              fill="rgba(10, 10, 13, 0.85)"
              stroke="var(--line-primary)"
              strokeWidth="1.2"
            />
            <line className="cam-stroke" x1="-22" y1="0" x2="-22" y2="12" stroke="var(--line-primary)" strokeWidth="1.2" />
            <line className="cam-stroke" x1="22" y1="0" x2="22" y2="12" stroke="var(--line-primary)" strokeWidth="1.2" />
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="0"
              rx="22"
              ry="12.5"
              fill="rgba(10, 10, 13, 0.9)"
              stroke="var(--line-primary)"
              strokeWidth="1.25"
            />
            <line className="cam-stroke" x1="-10" y1="-4" x2="10" y2="4" stroke="var(--line-secondary)" strokeWidth="1.1" />
          </g>

          {/* Right Shoulder: Shutter Speed Dial */}
          <g transform="translate(684, 342)">
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="14"
              rx="24"
              ry="13.5"
              fill="rgba(10, 10, 13, 0.85)"
              stroke="var(--line-primary)"
              strokeWidth="1.2"
            />
            <line className="cam-stroke" x1="-24" y1="0" x2="-24" y2="14" stroke="var(--line-primary)" strokeWidth="1.2" />
            <line className="cam-stroke" x1="24" y1="0" x2="24" y2="14" stroke="var(--line-primary)" strokeWidth="1.2" />
            {/* Knurling vertical lines */}
            {[-14, -5, 5, 14].map((x) => (
              <line key={x} className="cam-stroke" x1={x} y1="10" x2={x} y2="22" stroke="var(--line-secondary)" strokeWidth="0.8" />
            ))}
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="0"
              rx="24"
              ry="13.5"
              fill="rgba(10, 10, 13, 0.92)"
              stroke="var(--line-primary)"
              strokeWidth="1.3"
            />
            <line className="cam-stroke" x1="0" y1="0" x2="15" y2="-6" stroke="var(--accent-bright)" strokeWidth="1.5" />
          </g>

          {/* Glowing Burgundy Shutter Release Button */}
          <g transform="translate(716, 372)">
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="7"
              rx="13"
              ry="7.5"
              fill="rgba(10, 10, 13, 0.88)"
              stroke="var(--line-primary)"
              strokeWidth="1.1"
            />
            <ellipse
              className="cam-stroke"
              cx="0"
              cy="0"
              rx="10"
              ry="5.8"
              fill="var(--accent-primary)"
              stroke="var(--accent-bright)"
              strokeWidth="1.5"
              filter="url(#burgundyGlow)"
            />
          </g>
        </g>

        {/* ===================================================================
            LAYER 4: FOCAL-PLANE SHUTTER & MIRROR BOX (#cam-shutter)
           =================================================================== */}
        <g
          id="cam-shutter"
          className={layerClass('cam-shutter')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-shutter')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-shutter')}
        >
          {/* Mirror box chamber frame */}
          <polygon
            className="cam-stroke"
            points="540,348 630,400 630,478 540,426"
            fill="rgba(10, 10, 13, 0.72)"
            stroke="var(--line-primary)"
            strokeWidth="1.3"
          />
          {/* Titanium Shutter Curtain Slats */}
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={i}
              className="cam-stroke"
              x1="546"
              y1={364 + i * 14}
              x2="624"
              y2={409 + i * 14}
              stroke="var(--line-secondary)"
              strokeWidth="0.9"
            />
          ))}
          {/* 45-degree Reflex Mirror Plane */}
          <polygon
            className="cam-stroke"
            points="552,368 618,406 606,458 540,420"
            fill="rgba(242, 239, 233, 0.04)"
            stroke="var(--accent-bright)"
            strokeWidth="1.25"
          />
          {/* Mirror Specular Diagonal Glint */}
          <line className="cam-stroke" x1="564" y1="386" x2="588" y2="430" stroke="var(--line-primary)" strokeWidth="0.85" opacity="0.65" />
          <line className="cam-stroke" x1="576" y1="393" x2="598" y2="434" stroke="var(--line-primary)" strokeWidth="0.65" opacity="0.45" />
        </g>

        {/* ===================================================================
            LAYER 5: BAYONET LENS MOUNT FLANGE (#cam-mount)
           =================================================================== */}
        <g
          id="cam-mount"
          className={layerClass('cam-mount')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-mount')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-mount')}
        >
          {/* Rear flange thickness */}
          <g transform="translate(579, 413) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="84"
              fill="rgba(10, 10, 13, 0.72)"
              stroke="var(--line-secondary)"
              strokeWidth="1.2"
            />
          </g>
          {/* Front precision machined steel bayonet ring */}
          <g transform="translate(569, 419) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="84"
              fill="rgba(10, 10, 13, 0.65)"
              stroke="var(--line-primary)"
              strokeWidth="1.5"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="68"
              stroke="var(--line-primary)"
              strokeWidth="1.2"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="76"
              stroke="var(--line-secondary)"
              strokeWidth="0.75"
              strokeDasharray="4 6"
            />
            {/* 3 Bayonet Locking Lugs */}
            {[20, 140, 260].map((deg) => (
              <path
                key={deg}
                className="cam-stroke"
                d="M -18 -68 A 68 68 0 0 1 18 -68 L 14 -60 A 60 60 0 0 0 -14 -60 Z"
                transform={`rotate(${deg})`}
                stroke="var(--line-primary)"
                strokeWidth="1.05"
              />
            ))}
            {/* 8 Electronic Contacts along lower arc */}
            {[-42, -30, -18, -6, 6, 18, 30, 42].map((deg) => {
              const rad = ((deg + 90) * Math.PI) / 180;
              return (
                <circle
                  key={deg}
                  className="cam-stroke"
                  cx={Math.cos(rad) * 75}
                  cy={Math.sin(rad) * 75}
                  r="2.6"
                  stroke="var(--accent-bright)"
                  strokeWidth="1.1"
                />
              );
            })}
            {/* Red/Burgundy Lens Alignment Index Dot */}
            <circle
              className="cam-stroke"
              cx="0"
              cy="-76"
              r="4.5"
              fill="var(--accent-bright)"
              stroke="var(--accent-bright)"
              strokeWidth="1"
              filter="url(#burgundyGlow)"
            />
          </g>
        </g>

        {/* ===================================================================
            LAYER 6: FOCUS BARREL & 8-BLADE ROTATING IRIS (#cam-aperture)
           =================================================================== */}
        <g
          id="cam-aperture"
          className={layerClass('cam-aperture')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-aperture')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-aperture')}
        >
          {/* Rear Cylinder Ring */}
          <g transform="translate(546, 432) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="86"
              fill="rgba(10, 10, 13, 0.78)"
              stroke="var(--line-secondary)"
              strokeWidth="1.25"
            />
          </g>

          {/* Cylinder Top & Bottom Tangent Bridges */}
          <line className="cam-stroke" x1="503" y1="358" x2="474" y2="375" stroke="var(--line-primary)" strokeWidth="1.35" />
          <line className="cam-stroke" x1="589" y1="506" x2="560" y2="523" stroke="var(--line-primary)" strokeWidth="1.35" />
          {/* Barrel Focus Knurling Longitudinal Lines */}
          {[-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75].map((f, idx) => {
            const xOff = f * 43;
            const yOff = f * 74;
            return (
              <line
                key={idx}
                className="cam-stroke"
                x1={546 + xOff}
                y1={432 + yOff}
                x2={517 + xOff}
                y2={449 + yOff}
                stroke="var(--line-secondary)"
                strokeWidth="0.75"
                opacity="0.55"
              />
            );
          })}

          {/* Front Barrel Ring + True-Isometric 8-Blade Mechanical Iris */}
          <g transform="translate(517, 449) rotate(-30) scale(0.5774, 1)">
            {/* Subtle burgundy optical chamber glow */}
            <circle
              id="iris-core-glow"
              cx="0"
              cy="0"
              r="64"
              fill="url(#apertureCoreGlow)"
              opacity="0.7"
            />

            {/* Outer Knurled Ring */}
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="86"
              fill="rgba(10, 10, 13, 0.62)"
              stroke="var(--line-primary)"
              strokeWidth="1.5"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="72"
              stroke="var(--accent-line)"
              strokeWidth="1.15"
            />

            {/* Radial Aperture Scale Ticks */}
            {KNURL_TICKS.map((tick, idx) => (
              <line
                key={idx}
                className="cam-stroke"
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                stroke={idx % 6 === 0 ? 'var(--accent-bright)' : 'var(--line-secondary)'}
                strokeWidth={idx % 6 === 0 ? '1.3' : '0.8'}
              />
            ))}

            {/* 8 Individually Animated Mechanical Iris Blades */}
            <g id="iris-blades-assembly">
              {IRIS_ANGLES.map((deg) => (
                <g key={deg} transform={`rotate(${deg})`}>
                  <g className="iris-blade-leaf" style={{ transformOrigin: '0px -68px' }}>
                    <path
                      className="cam-stroke"
                      d="M 0 -68 C 28 -64, 48 -42, 54 -14 L 18 -18 C 10 -34, -4 -48, -14 -64 Z"
                      fill="rgba(16, 16, 22, 0.88)"
                      stroke="var(--line-primary)"
                      strokeWidth="1.15"
                    />
                    <circle cx="0" cy="-64" r="1.8" fill="var(--accent-bright)" />
                  </g>
                </g>
              ))}
            </g>

            {/* Inner Aperture Center Ring (becomes the zoom portal in Phase 4) */}
            <circle
              id="aperture-portal-ring"
              className="cam-stroke"
              cx="0"
              cy="0"
              r="24"
              stroke="var(--accent-bright)"
              strokeWidth="1.4"
              filter="url(#burgundyGlow)"
            />
          </g>
        </g>

        {/* ===================================================================
            LAYER 7: FRONT OPTICAL ELEMENT & LENS HOOD (#cam-front-lens)
           =================================================================== */}
        <g
          id="cam-front-lens"
          className={layerClass('cam-front-lens')}
          data-cursor="INSPECT"
          onMouseEnter={() => onLayerHover('cam-front-lens')}
          onMouseLeave={() => onLayerHover(null)}
          onClick={() => onLayerSelect('cam-front-lens')}
        >
          {/* Rear Hood Base Ring */}
          <g transform="translate(495, 462) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="90"
              fill="rgba(10, 10, 13, 0.72)"
              stroke="var(--line-secondary)"
              strokeWidth="1.2"
            />
          </g>

          {/* Hood Tangent Cylinder Edges */}
          <line className="cam-stroke" x1="450" y1="384" x2="418" y2="403" stroke="var(--line-primary)" strokeWidth="1.4" />
          <line className="cam-stroke" x1="540" y1="540" x2="508" y2="559" stroke="var(--line-primary)" strokeWidth="1.4" />

          {/* Burgundy Optical Signature Pinstripe around Front Barrel */}
          <g transform="translate(479, 471) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="91"
              stroke="var(--accent-bright)"
              strokeWidth="1.9"
              filter="url(#burgundyGlow)"
            />
          </g>

          {/* Front Filter Rim & Multi-Coated Aspherical Optical Glass */}
          <g transform="translate(463, 481) rotate(-30) scale(0.5774, 1)">
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="92"
              fill="rgba(10, 10, 13, 0.45)"
              stroke="var(--line-primary)"
              strokeWidth="1.65"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="78"
              stroke="var(--line-primary)"
              strokeWidth="1.2"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="62"
              stroke="var(--line-secondary)"
              strokeWidth="1"
            />
            <circle
              className="cam-stroke"
              cx="0"
              cy="0"
              r="42"
              stroke="var(--line-secondary)"
              strokeWidth="0.8"
              strokeDasharray="3 5"
            />

            {/* Optical Convex Glass Coating Reflection Arcs */}
            <path
              className="cam-stroke"
              d="M -46 -30 A 56 56 0 0 1 18 -52"
              stroke="var(--line-primary)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              className="cam-stroke"
              d="M -34 -20 A 40 40 0 0 1 12 -38"
              stroke="var(--accent-bright)"
              strokeWidth="1.1"
              strokeLinecap="round"
            />
            <path
              className="cam-stroke"
              d="M 28 38 A 48 48 0 0 1 -18 46"
              stroke="var(--line-secondary)"
              strokeWidth="1"
              strokeLinecap="round"
            />

            {/* Precision Optical Crosshair Center */}
            <line className="cam-stroke" x1="-10" y1="0" x2="10" y2="0" stroke="var(--accent-bright)" strokeWidth="0.9" />
            <line className="cam-stroke" x1="0" y1="-10" x2="0" y2="10" stroke="var(--accent-bright)" strokeWidth="0.9" />
          </g>
        </g>

        {/* ===================================================================
            ENGINEERING CALLOUT LEADER LINES (Desktop only — paired with cards)
           =================================================================== */}
        <g id="cam-callouts" className="pointer-events-none hidden lg:block">
          {/* 01 Front Lens -> Left Bottom */}
          <path
            className="callout-line"
            d="M 220 618 L 160 618 L 130 592"
            stroke="var(--accent-bright)"
            strokeWidth="1.15"
          />
          <circle className="callout-dot" cx="220" cy="618" r="3.5" fill="var(--accent-bright)" />

          {/* 02 Aperture Iris -> Left Upper */}
          <path
            className="callout-line"
            d="M 335 516 L 260 410 L 185 352 L 155 352"
            stroke="var(--accent-bright)"
            strokeWidth="1.15"
          />
          <circle className="callout-dot" cx="335" cy="516" r="3.5" fill="var(--accent-bright)" />

          {/* 03 Top Deck / Prism -> Top Right */}
          <path
            className="callout-line"
            d="M 702 154 L 820 88 L 916 88"
            stroke="var(--accent-bright)"
            strokeWidth="1.15"
          />
          <circle className="callout-dot" cx="702" cy="154" r="3.5" fill="var(--accent-bright)" />

          {/* 04 Sensor Backplate -> Bottom Right */}
          <path
            className="callout-line"
            d="M 885 338 L 950 422 L 950 470"
            stroke="var(--accent-bright)"
            strokeWidth="1.15"
          />
          <circle className="callout-dot" cx="885" cy="338" r="3.5" fill="var(--accent-bright)" />
        </g>
      </g>
    </svg>
  );
}
