/**
 * Decorative circuit board: fine traces, junction nodes and slow light pulses.
 * Pure SVG + CSS, so it adds no dependency and no layout weight.
 */
const traces = [
  "M-30 84 H128 L176 132 H352 L398 88 H566 L612 134 H790",
  "M-20 246 H96 L140 202 H310 L352 246 H520 L564 202 H742 L786 246 H1040",
  "M-30 388 H150 L198 340 H372 L416 386 H604 L648 342 H860 L906 388 H1220",
  "M-20 512 H210 L258 464 H430 L474 510 H690 L734 466 H980",
  "M196 -20 V84 L244 132 V246",
  "M1010 -20 V202 L962 250 V388",
  "M120 620 V512 L168 464 V388",
  "M618 620 V510 L666 462 V386",
];

const nodes: Array<[number, number]> = [
  [128, 84],
  [352, 132],
  [566, 88],
  [96, 246],
  [310, 202],
  [520, 246],
  [742, 202],
  [150, 388],
  [372, 340],
  [604, 386],
  [860, 342],
  [210, 512],
  [430, 464],
  [690, 510],
  [244, 246],
  [962, 388],
  [168, 464],
  [666, 462],
];

export function CircuitBackground() {
  return (
    <div className="circuit-bg" aria-hidden="true">
      <svg viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice">
        <g className="circuit-traces">
          {traces.map((trace, index) => (
            <path key={index} d={trace} />
          ))}
        </g>
        <g className="circuit-nodes">
          {nodes.map(([cx, cy], index) => (
            <circle key={index} cx={cx} cy={cy} r={index % 3 === 0 ? 3 : 2} />
          ))}
        </g>
        <g className="circuit-pulses">
          {traces.slice(0, 4).map((trace, index) => (
            <path
              key={index}
              d={trace}
              style={{ animationDelay: `${index * -2.4}s` }}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
