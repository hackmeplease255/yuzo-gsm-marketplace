/**
 * Circuit board behind the hero fan, carried over from the reference hero's
 * artwork. Every class is scoped by `.nx-hero-root .nx-board-*` in Hero.module.css so
 * it only paints inside the hero.
 */
export function HeroBoard() {
  return (
    <div className="nx-board" aria-hidden="true">
      <svg focusable="false" viewBox="0 -200 1800 960">
        <defs>
          <pattern
            height="160"
            id="nx-board-tile"
            patternUnits="userSpaceOnUse"
            width="160"
            x="5"
            y="58"
          >
            <path
              className="nx-board-pcb"
              d="M0 20.5H21M28 20.5H56.5L72.5 36.5H112.5L128.5 20.5H160M24.5 0V17M24.5 24V56.5L40.5 72.5V104.5L24.5 120.5V160M56.5 160V136.5L72.5 120.5H96.5M112.5 36.5V64.5L128.5 80.5H140M84.5 36.5V52M94.5 85V88.5M100.5 85V88.5M106.5 85V88.5M94.5 104.5V108M100.5 104.5V108M106.5 104.5V108"
              fill="none"
            />
            <rect
              className="nx-board-pcb"
              fill="none"
              height="16"
              rx="2"
              width="24"
              x="88.5"
              y="88.5"
            />
            <g className="nx-board-pcb-pad" fill="none">
              <rect height="6" rx="1" width="9" x="56" y="84" />
              <rect height="6" rx="1" width="9" x="56" y="96" />
              <rect height="9" rx="1" width="6" x="136" y="128" />
              <rect height="9" rx="1" width="6" x="146" y="128" />
            </g>
            <g className="nx-board-pcb-via" fill="none">
              <circle cx="24.5" cy="20.5" r="3.5" />
              <circle cx="100" cy="120.5" r="3.5" />
              <circle cx="143.5" cy="80.5" r="3.5" />
              <circle cx="84.5" cy="55.5" r="3.5" />
            </g>
          </pattern>
          <pattern
            height="6.4"
            id="nx-board-bga"
            patternUnits="userSpaceOnUse"
            width="6.4"
            x="375"
            y="57"
          >
            <circle className="nx-board-dot" cx="3.2" cy="3.2" fill="none" r="1.1" />
          </pattern>
          <path d="M880 296H932L948 312V560" id="nx-board-run-main" />
          <path
            d="M880 116H1046L1062 100H1420M904 245H958M986 245H1010L1026 261V330"
            id="nx-board-run-soft"
          />
          <linearGradient
            gradientUnits="userSpaceOnUse"
            id="nx-board-fade"
            x1="181"
            x2="642"
            y1="0"
            y2="0"
          >
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
          <mask
            height="960"
            id="nx-board-ext"
            maskUnits="userSpaceOnUse"
            width="1800"
            x="0"
            y="-200"
          >
            <rect fill="url(#nx-board-fade)" height="960" width="1800" x="0" y="-200" />
            <path
              d="M320 760V96A90 90 0 0 1 410 6H790A90 90 0 0 1 880 96V760Z"
              fill="#000"
              stroke="#000"
              strokeWidth="20"
            />
            <use fill="none" href="#nx-board-run-main" stroke="#000" strokeWidth="14" />
            <use fill="none" href="#nx-board-run-soft" stroke="#000" strokeWidth="14" />
            <rect fill="#000" height="34" rx="4" width="44" x="950" y="228" />
          </mask>
        </defs>
        <g className="nx-board-out">
          <rect
            fill="url(#nx-board-tile)"
            height="960"
            mask="url(#nx-board-ext)"
            width="1800"
            x="0"
            y="-200"
          />
          <use className="nx-board-run is-soft" fill="none" href="#nx-board-run-soft" />
          <use className="nx-board-run" fill="none" href="#nx-board-run-main" />
          <rect
            className="nx-board-run-pad"
            fill="none"
            height="8"
            rx="1"
            width="5"
            x="896"
            y="292"
          />
          <g className="nx-board-run-via" fill="none">
            <circle cx="948" cy="512" r="3.5" />
            <circle cx="1026" cy="334" r="3.5" />
            <circle cx="1240" cy="100" r="3.5" />
          </g>
          <rect
            className="nx-board-part"
            fill="none"
            height="18"
            rx="2"
            width="28"
            x="958"
            y="236"
          />
          <path
            className="nx-board-line"
            d="M964 236V232M972 236V232M980 236V232M964 254V258M972 254V258M980 254V258"
            fill="none"
          />
        </g>
        <path
          className="nx-board-body"
          d="M320 760V96A90 90 0 0 1 410 6H790A90 90 0 0 1 880 96V760Z"
          fill="none"
        />
        <path
          className="nx-board-screen"
          d="M334 760V96A76 76 0 0 1 410 20H790A76 76 0 0 1 866 96V760"
          fill="none"
        />
        <path
          className="nx-board-body-cut"
          d="M440 6V20M760 6V20M320 474H334M866 474H880"
          fill="none"
        />
        <rect className="nx-board-part" fill="none" height="22" rx="2" width="5" x="315" y="104" />
        <rect
          className="nx-board-part"
          fill="none"
          height="24"
          rx="12"
          width="100"
          x="550"
          y="28"
        />
        <circle className="nx-board-lens-core" cx="633" cy="40" fill="none" r="4.5" />
        <g className="nx-board-part" fill="none">
          <circle cx="498" cy="40" r="5" />
          <circle cx="702" cy="40" r="5" />
        </g>
        <g className="nx-board-dot" fill="none">
          <circle cx="498" cy="40" r="1.6" />
          <circle cx="702" cy="40" r="1.6" />
        </g>
        <rect className="nx-board-part" fill="none" height="58" rx="6" width="58" x="362" y="44" />
        <rect
          className="nx-board-die"
          fill="url(#nx-board-bga)"
          height="32"
          rx="3"
          width="32"
          x="375"
          y="57"
        />
        <circle className="nx-board-dot" cx="369" cy="51" fill="none" r="1.8" />
        <path
          className="nx-board-line"
          d="M371 44V39M381 44V39M391 44V39M401 44V39M411 44V39M420 53H425M420 63H425M420 73H425M420 83H425M420 93H425M425 57H436M391 102V112L399 120V134"
          fill="none"
        />
        <rect className="nx-board-part" fill="none" height="18" rx="2" width="24" x="436" y="48" />
        <g className="nx-board-pad" fill="none">
          <rect height="5" rx="1" width="8" x="436" y="76" />
          <rect height="5" rx="1" width="8" x="450" y="76" />
          <rect height="5" rx="1" width="8" x="436" y="88" />
        </g>
        <rect className="nx-board-part" fill="none" height="86" rx="24" width="86" x="748" y="30" />
        <g className="nx-board-lens" fill="none">
          <circle cx="771" cy="53" r="14" />
          <circle cx="811" cy="93" r="14" />
        </g>
        <g className="nx-board-line" fill="none">
          <circle cx="771" cy="53" r="8.5" />
          <circle cx="811" cy="93" r="8.5" />
          <circle cx="811" cy="53" r="4.5" />
        </g>
        <g className="nx-board-lens-core" fill="none">
          <circle cx="771" cy="53" r="3.2" />
          <circle cx="811" cy="93" r="3.2" />
        </g>
        <circle className="nx-board-dot" cx="771" cy="93" fill="none" r="1.6" />
        <path
          className="nx-board-part"
          d="M372 760V518A22 22 0 0 1 394 496H806A22 22 0 0 1 828 518V760"
          fill="none"
        />
        <path
          className="nx-board-line"
          d="M386 760V524A14 14 0 0 1 400 510H800A14 14 0 0 1 814 524V760"
          fill="none"
        />
        <rect className="nx-board-part" fill="none" height="12" rx="2" width="32" x="702" y="478" />
        <path
          className="nx-board-line"
          d="M709 482V486M715 482V486M721 482V486M727 482V486M718 478V466L730 454V438"
          fill="none"
        />
      </svg>
    </div>
  );
}
