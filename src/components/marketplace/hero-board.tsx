const CIRCUIT_MAIN = "M120 462H552L612 402V316L592 296V182L614 160V64L596 46V10";
const CIRCUIT_ALT = "M22 448V370L8 356V228L26 210V86L10 70V14";

/**
 * Animated cyan circuit light that runs behind the hero cards, travelling
 * bottom -> top along a PCB trace. The dash pattern is normalised with
 * pathLength so one dash crosses the whole trace each loop. When `signalId`
 * changes, a one-shot signal runs up the main trace and bursts at the top to
 * announce the next card (same sequence as the reference hero).
 */
export function HeroCircuitFlow({ signalId = 0 }: { signalId?: number }) {
  return (
    <div className="hero-circuit-flow" aria-hidden="true">
      <svg viewBox="0 0 640 470" preserveAspectRatio="none" focusable="false">
        <g className="hero-circuit-traces">
          <path d={CIRCUIT_MAIN} vectorEffect="non-scaling-stroke" />
          <path d={CIRCUIT_ALT} vectorEffect="non-scaling-stroke" />
        </g>
        <path className="hero-circuit-glow" d={CIRCUIT_MAIN} pathLength={1000} />
        <path className="hero-circuit-spark" d={CIRCUIT_MAIN} pathLength={1000} />
        <path className="hero-circuit-glow is-alt" d={CIRCUIT_ALT} pathLength={1000} />
        <path className="hero-circuit-spark is-alt" d={CIRCUIT_ALT} pathLength={1000} />
        <g>
          <circle className="hero-circuit-node" cx="552" cy="462" r="3.2" />
          <circle className="hero-circuit-node" cx="612" cy="402" r="3.2" />
          <circle className="hero-circuit-node" cx="592" cy="296" r="3.2" />
          <circle className="hero-circuit-node" cx="614" cy="160" r="3.2" />
          <circle className="hero-circuit-node" cx="596" cy="46" r="3.2" />
          <circle className="hero-circuit-node" cx="26" cy="210" r="2.8" />
          <circle className="hero-circuit-node" cx="10" cy="70" r="2.8" />
        </g>
        {signalId > 0 && (
          <>
            {/* CSS offset-path drives the travel: SMIL animateMotion anchors to
                the SVG timeline start, so a runner mounted later freezes at
                the path end instead of climbing the trace. */}
            <g key={`runner-${signalId}`} className="hero-circuit-runner">
              <circle className="hero-circuit-runner-glow" r="8" />
              <circle className="hero-circuit-runner-core" r="2.8" />
            </g>
            <circle
              key={`burst-${signalId}`}
              className="hero-circuit-burst"
              cx="596"
              cy="46"
              r="8"
            />
          </>
        )}
      </svg>
    </div>
  );
}

/**
 * Reference-style hero backdrop: a faint phone-teardown circuit board that sits
 * behind the service deck. Pure SVG + CSS, no dependency and no layout weight.
 */
export function HeroBoard() {
  return (
    <div className="hero-board" aria-hidden="true">
      <svg viewBox="0 -200 1800 960" focusable="false">
        <defs>
          <pattern
            id="hero-board-tile"
            width="160"
            height="160"
            patternUnits="userSpaceOnUse"
            x="5"
            y="58"
          >
            <path
              className="hero-board-pcb"
              fill="none"
              d="M0 20.5H21M28 20.5H56.5L72.5 36.5H112.5L128.5 20.5H160M24.5 0V17M24.5 24V56.5L40.5 72.5V104.5L24.5 120.5V160M56.5 160V136.5L72.5 120.5H96.5M112.5 36.5V64.5L128.5 80.5H140M84.5 36.5V52M94.5 85V88.5M100.5 85V88.5M106.5 85V88.5M94.5 104.5V108M100.5 104.5V108M106.5 104.5V108"
            />
            <rect className="hero-board-pcb" fill="none" x="88.5" y="88.5" width="24" height="16" rx="2" />
            <g className="hero-board-pcb-pad" fill="none">
              <rect x="56" y="84" width="9" height="6" rx="1" />
              <rect x="56" y="96" width="9" height="6" rx="1" />
              <rect x="136" y="128" width="6" height="9" rx="1" />
              <rect x="146" y="128" width="6" height="9" rx="1" />
            </g>
            <g className="hero-board-pcb-via" fill="none">
              <circle cx="24.5" cy="20.5" r="3.5" />
              <circle cx="100" cy="120.5" r="3.5" />
              <circle cx="143.5" cy="80.5" r="3.5" />
              <circle cx="84.5" cy="55.5" r="3.5" />
            </g>
          </pattern>
          <pattern
            id="hero-board-bga"
            width="6.4"
            height="6.4"
            patternUnits="userSpaceOnUse"
            x="375"
            y="57"
          >
            <circle className="hero-board-dot" fill="none" cx="3.2" cy="3.2" r="1.1" />
          </pattern>
          <path id="hero-board-run-main" d="M880 296H932L948 312V560" />
          <path
            id="hero-board-run-soft"
            d="M880 116H1046L1062 100H1420M904 245H958M986 245H1010L1026 261V330"
          />
          <linearGradient
            id="hero-board-fade"
            gradientUnits="userSpaceOnUse"
            x1="181"
            y1="0"
            x2="642"
            y2="0"
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <mask
            id="hero-board-ext"
            maskUnits="userSpaceOnUse"
            x="0"
            y="-200"
            width="1800"
            height="960"
          >
            <rect x="0" y="-200" width="1800" height="960" fill="url(#hero-board-fade)" />
            <path
              d="M320 760V96A90 90 0 0 1 410 6H790A90 90 0 0 1 880 96V760Z"
              fill="#000"
              stroke="#000"
              strokeWidth="20"
            />
            <use href="#hero-board-run-main" fill="none" stroke="#000" strokeWidth="14" />
            <use href="#hero-board-run-soft" fill="none" stroke="#000" strokeWidth="14" />
            <rect x="950" y="228" width="44" height="34" rx="4" fill="#000" />
          </mask>
        </defs>

        <g className="hero-board-out">
          <rect x="0" y="-200" width="1800" height="960" fill="url(#hero-board-tile)" mask="url(#hero-board-ext)" />
          <use href="#hero-board-run-soft" className="hero-board-run is-soft" fill="none" />
          <use href="#hero-board-run-main" className="hero-board-run" fill="none" />
          <use href="#hero-board-run-main" className="hero-board-pulse" fill="none" />
          <rect className="hero-board-run-pad" fill="none" x="896" y="292" width="5" height="8" rx="1" />
          <g className="hero-board-run-via" fill="none">
            <circle cx="948" cy="512" r="3.5" />
            <circle cx="1026" cy="334" r="3.5" />
            <circle cx="1240" cy="100" r="3.5" />
          </g>
          <rect className="hero-board-part" fill="none" x="958" y="236" width="28" height="18" rx="2" />
          <path
            className="hero-board-line"
            fill="none"
            d="M964 236V232M972 236V232M980 236V232M964 254V258M972 254V258M980 254V258"
          />
        </g>

        <path className="hero-board-body" fill="none" d="M320 760V96A90 90 0 0 1 410 6H790A90 90 0 0 1 880 96V760Z" />
        <path
          className="hero-board-screen"
          fill="none"
          d="M334 760V96A76 76 0 0 1 410 20H790A76 76 0 0 1 866 96V760"
        />
        <path className="hero-board-body-cut" fill="none" d="M440 6V20M760 6V20M320 474H334M866 474H880" />
        <rect className="hero-board-part" fill="none" x="315" y="104" width="5" height="22" rx="2" />
        <rect className="hero-board-part" fill="none" x="550" y="28" width="100" height="24" rx="12" />
        <circle className="hero-board-lens-core" fill="none" cx="633" cy="40" r="4.5" />
        <g className="hero-board-part" fill="none">
          <circle cx="498" cy="40" r="5" />
          <circle cx="702" cy="40" r="5" />
        </g>
        <g className="hero-board-dot" fill="none">
          <circle cx="498" cy="40" r="1.6" />
          <circle cx="702" cy="40" r="1.6" />
        </g>
        <rect className="hero-board-part" fill="none" x="362" y="44" width="58" height="58" rx="6" />
        <rect className="hero-board-die" x="375" y="57" width="32" height="32" rx="3" fill="url(#hero-board-bga)" />
        <circle className="hero-board-dot" fill="none" cx="369" cy="51" r="1.8" />
        <path
          className="hero-board-line"
          fill="none"
          d="M371 44V39M381 44V39M391 44V39M401 44V39M411 44V39M420 53H425M420 63H425M420 73H425M420 83H425M420 93H425M425 57H436M391 102V112L399 120V134"
        />
        <rect className="hero-board-part" fill="none" x="436" y="48" width="24" height="18" rx="2" />
        <g className="hero-board-pad" fill="none">
          <rect x="436" y="76" width="8" height="5" rx="1" />
          <rect x="450" y="76" width="8" height="5" rx="1" />
          <rect x="436" y="88" width="8" height="5" rx="1" />
        </g>
        <rect className="hero-board-part" fill="none" x="748" y="30" width="86" height="86" rx="24" />
        <g className="hero-board-lens" fill="none">
          <circle cx="771" cy="53" r="14" />
          <circle cx="811" cy="93" r="14" />
        </g>
        <g className="hero-board-line" fill="none">
          <circle cx="771" cy="53" r="8.5" />
          <circle cx="811" cy="93" r="8.5" />
          <circle cx="811" cy="53" r="4.5" />
        </g>
        <g className="hero-board-lens-core" fill="none">
          <circle cx="771" cy="53" r="3.2" />
          <circle cx="811" cy="93" r="3.2" />
        </g>
        <circle className="hero-board-dot" fill="none" cx="771" cy="93" r="1.6" />
        <path
          className="hero-board-part"
          fill="none"
          d="M372 760V518A22 22 0 0 1 394 496H806A22 22 0 0 1 828 518V760"
        />
        <path
          className="hero-board-line"
          fill="none"
          d="M386 760V524A14 14 0 0 1 400 510H800A14 14 0 0 1 814 524V760"
        />
        <rect className="hero-board-part" fill="none" x="702" y="478" width="32" height="12" rx="2" />
        <path
          className="hero-board-line"
          fill="none"
          d="M709 482V486M715 482V486M721 482V486M727 482V486M718 478V466L730 454V438"
        />
      </svg>
    </div>
  );
}
