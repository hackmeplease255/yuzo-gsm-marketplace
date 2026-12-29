// Motion for the TECHFIX UNLOCKER HUB top section, carried over from the
// reference site's script: the signal that runs up the circuit, the card that
// wakes and comes to the front, the gold outline drawn around it, and pausing
// while hovered, focused, hidden or off screen.

type Place = [number, number, number, number];
type Rest = { wait: number; at: number; id: number };

const EASE_IN = "cubic-bezier(.2,.8,.2,1)";
const EASE_OUT = "cubic-bezier(.4,0,.2,1)";
const EASE_WRAP = "cubic-bezier(.45,0,.25,1)";
const REST = 4200;

const PULSE_WIDE: Keyframe[] = [
  { transform: "translate(52px,236px)", opacity: 0, offset: 0 },
  { transform: "translate(52px,213.7px)", opacity: 1, offset: 0.08 },
  { transform: "translate(52px,16px)", opacity: 1, offset: 0.7896 },
  { transform: "translate(36px,0px)", opacity: 1, offset: 0.8708 },
  { transform: "translate(0px,0px)", opacity: 1, offset: 1 },
];
const PULSE_NARROW: Keyframe[] = [
  { transform: "translate(0px,0px)", opacity: 0, offset: 0 },
  { transform: "translate(0px,11.78px)", opacity: 1, offset: 0.1 },
  { transform: "translate(0px,24px)", opacity: 1, offset: 0.2037 },
  { transform: "translate(74px,24px)", opacity: 1, offset: 0.8319 },
  { transform: "translate(88px,10px)", opacity: 1, offset: 1 },
];
const OUTLINE = {
  wide: {
    size: [268, 358],
    at: -4,
    paths: [
      "M262.5 175V18A20.5 20.5 0 0 0 242 -2.5H18A20.5 20.5 0 0 0 -2.5 18V175",
      "M262.5 175V332A20.5 20.5 0 0 1 242 352.5H18A20.5 20.5 0 0 1 -2.5 332V175",
    ],
  },
  narrow: {
    size: [156, 226],
    at: -3,
    paths: [
      "M75 222H16A18 18 0 0 1 -2 204V16A18 18 0 0 1 16 -2H75",
      "M75 222H134A18 18 0 0 0 152 204V16A18 18 0 0 0 134 -2H75",
    ],
  },
} as const;

export function initHero(root: HTMLElement): () => void {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listeners = new AbortController();
  const signal = listeners.signal;
  const observers: IntersectionObserver[] = [];
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
    return id;
  };
  const stop = (id: number) => {
    window.clearTimeout(id);
    timers.delete(id);
  };

  const syncVw = () =>
    root.style.setProperty("--nx-vw", `${document.documentElement.clientWidth}px`);
  window.addEventListener("resize", syncVw, { passive: true, signal });
  syncVw();

  const fan = root.querySelector<HTMLElement>("[data-fan]");
  const cards = fan ? Array.from(fan.querySelectorAll<HTMLElement>("[data-fan-card]")) : [];
  const dots = fan ? Array.from(fan.querySelectorAll<HTMLElement>("[data-fan-dot]")) : [];
  const count = cards.length;

  if (fan && count > 1) {
    const boardSignal = fan.querySelector<HTMLElement>(".nx-board-signal");
    const sparkWide = fan.querySelector<HTMLElement>(".nx-board-spark");
    const pulseNarrow = fan.querySelector<HTMLElement>(".nx-fan-pulse");
    const sparkNarrow = fan.querySelector<HTMLElement>(".nx-fan-spark");
    const live = !reduce && typeof fan.animate === "function";
    const narrowQuery = window.matchMedia("(max-width: 960px)");
    const narrow = () => narrowQuery.matches;
    const slotOf = (i: number, front: number) => (i - front + count) % count;

    let front = 0;
    const wrapTimers: number[] = [];
    const moves: (Animation | null)[] = [];
    const outlines: (Animation[] | null)[] = [];

    const paint = (next: number) => {
      front = next;
      cards.forEach((card, i) => {
        const slot = String(slotOf(i, next));
        card.setAttribute("data-slot", slot);
        const link = card.querySelector<HTMLElement>("a");
        if (link) link.tabIndex = slot === "0" ? 0 : -1;
      });
      dots.forEach((dot, i) => {
        if (i === next) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    };

    const place = (card: HTMLElement): Place => {
      const style = window.getComputedStyle(card);
      const read = (name: string, fallback: number) => {
        const value = parseFloat(style.getPropertyValue(name));
        return Number.isNaN(value) ? fallback : value;
      };
      return [read("--nx-fx", 0), read("--nx-fy", 0), read("--nx-fr", 0), read("--nx-fs", 1)];
    };
    const transformOf = (p: Place) =>
      `translate(${p[0]}px,${p[1]}px) rotate(${p[2]}deg) scale(${p[3]})`;

    const shade = (card: HTMLElement) => {
      const lift = card.querySelector<HTMLElement>(".nx-fan-lift");
      if (!lift) return;
      lift.animate([{ opacity: 0.2 }, { opacity: 0.46, offset: 0.5 }, { opacity: 0.2 }], {
        duration: 720,
        easing: "ease-in-out",
        pseudoElement: "::after",
      });
    };

    const go = (wanted: number) => {
      const target = ((wanted % count) + count) % count;
      if (target === front) return false;
      const prev = front;
      if (!live) {
        cards.forEach((card, i) => {
          const was = slotOf(i, prev);
          const slot = slotOf(i, target);
          if ((was === 1 && slot === 2) || (was === 2 && slot === 1)) {
            card.classList.add("is-wrapping");
            const old = wrapTimers[i];
            if (old !== undefined) stop(old);
            wrapTimers[i] = later(() => card.classList.remove("is-wrapping"), 550);
          }
        });
        paint(target);
        return true;
      }
      const small = narrow();
      const starts = cards.map((card, i) => ({
        place: place(card),
        now: moves[i] ? window.getComputedStyle(card).transform : null,
      }));
      cards.forEach((card, i) => {
        moves[i]?.cancel();
        moves[i] = null;
        card.classList.remove("is-coming", "is-wrapping");
      });
      paint(target);
      cards.forEach((card, i) => {
        const start = starts[i];
        if (!start) return;
        const was = slotOf(i, prev);
        const slot = slotOf(i, target);
        const from = start.place;
        const to = place(card);
        const first = start.now ?? transformOf(from);
        let frames: Keyframe[] = [{ transform: first }, { transform: transformOf(to) }];
        let timing: KeyframeAnimationOptions = { duration: 600, easing: EASE_OUT };
        if (slot === 0) {
          card.classList.add("is-coming");
          timing = { duration: 640, easing: EASE_IN };
        } else if (was !== 0) {
          card.classList.add("is-wrapping");
          const dip: Place = [
            (from[0] + to[0]) / 2,
            Math.max(from[1], to[1]) + (small ? 14 : 22),
            0,
            small ? 0.78 : 0.82,
          ];
          frames = [
            { transform: first },
            { transform: transformOf(dip), offset: 0.5 },
            { transform: transformOf(to) },
          ];
          timing = { duration: 720, easing: EASE_WRAP };
          shade(card);
        }
        const move = card.animate(frames, timing);
        moves[i] = move;
        move.onfinish = () => {
          if (moves[i] !== move) return;
          moves[i] = null;
          card.classList.remove("is-coming", "is-wrapping");
        };
      });
      return true;
    };

    const outline = (i: number) => {
      const layout = narrow() ? "narrow" : "wide";
      const lift = cards[i]?.querySelector<HTMLElement>(".nx-fan-lift");
      if (!lift) return null;
      let svg = lift.querySelector<SVGSVGElement>(".nx-fan-outline");
      if (svg && svg.getAttribute("data-layout") === layout) return svg;
      svg?.remove();
      const shape = OUTLINE[layout];
      const ns = "http://www.w3.org/2000/svg";
      const made = document.createElementNS(ns, "svg");
      made.setAttribute("class", "nx-fan-outline");
      made.setAttribute("data-layout", layout);
      made.setAttribute("width", String(shape.size[0]));
      made.setAttribute("height", String(shape.size[1]));
      made.setAttribute("viewBox", `${shape.at} ${shape.at} ${shape.size[0]} ${shape.size[1]}`);
      made.setAttribute("aria-hidden", "true");
      made.setAttribute("focusable", "false");
      for (const kind of ["is-halo", "is-line"]) {
        for (const d of shape.paths) {
          const path = document.createElementNS(ns, "path");
          path.setAttribute("class", kind);
          path.setAttribute("d", d);
          path.setAttribute("pathLength", "1");
          made.appendChild(path);
        }
      }
      lift.appendChild(made);
      return made;
    };
    const glow = (i: number, delay: number, quick: boolean) => {
      const svg = outline(i);
      if (!svg) return;
      outlines[i]?.forEach((a) => a.cancel());
      const draw = quick ? 520 : 700;
      const total = delay + draw + 140 + 520;
      const list = Array.from(svg.querySelectorAll("path"), (path) =>
        path.animate([{ strokeDashoffset: "1.01" }, { strokeDashoffset: "0" }], {
          duration: draw,
          delay,
          easing: "cubic-bezier(.65,0,.35,1)",
          fill: "both",
        }),
      );
      const fade = svg.animate(
        [{ opacity: 1 }, { opacity: 1, offset: (delay + draw + 140) / total }, { opacity: 0 }],
        { duration: total, easing: "linear" },
      );
      list.push(fade);
      outlines[i] = list;
      fade.onfinish = () => {
        if (outlines[i] !== list) return;
        list.forEach((a) => a.cancel());
        outlines[i] = null;
      };
    };

    let phase: "off" | "rest" | "pulse" | "wake" | "turn" | "idle" = "off";
    const why: Record<string, boolean> = {};
    let held = false;
    let rest: Rest | null = null;
    let pulse: { el: HTMLElement; anim: Animation } | null = null;
    let wakeTimer = 0;
    let turnTimer = 0;

    const restStop = () => {
      if (rest) {
        stop(rest.id);
        rest = null;
      }
    };
    const restResume = () => {
      const current = rest;
      if (!current || current.id) return;
      current.at = Date.now();
      current.id = later(
        () => {
          rest = null;
          send();
        },
        Math.max(current.wait, 0),
      );
    };
    const restPause = () => {
      const current = rest;
      if (!current || !current.id) return;
      stop(current.id);
      current.id = 0;
      current.wait = Math.max(current.wait - (Date.now() - current.at), 1200);
    };
    const restStart = (ms: number) => {
      restStop();
      phase = "rest";
      rest = { wait: ms, at: 0, id: 0 };
      if (!held) restResume();
    };
    const pulseFade = () => {
      const current = pulse;
      pulse = null;
      if (!current) return;
      const style = window.getComputedStyle(current.el);
      const at = style.transform;
      const seen = style.opacity;
      current.anim.cancel();
      current.el.animate(
        [
          { transform: at, opacity: seen },
          { transform: at, opacity: 0 },
        ],
        { duration: 200, easing: "ease-out" },
      );
    };
    const arrive = () => {
      phase = "wake";
      const spark = narrow() ? sparkNarrow : sparkWide;
      spark?.animate(
        [
          { transform: "scale(.2)", opacity: 0.95 },
          { transform: "scale(1.35)", opacity: 0 },
        ],
        { duration: 480, easing: EASE_IN },
      );
      const next = (front + 1) % count;
      const card = cards[next];
      if (!card) return;
      card.classList.add("is-waking");
      wakeTimer = later(() => {
        card.classList.remove("is-waking");
        phase = "turn";
        go(next);
        glow(next, 380, false);
        turnTimer = later(() => restStart(REST), 760);
      }, 280);
    };
    const send = () => {
      const small = narrow();
      const el = small ? pulseNarrow : boardSignal;
      if (!el) {
        arrive();
        return;
      }
      phase = "pulse";
      const anim = el.animate(small ? PULSE_NARROW : PULSE_WIDE, {
        duration: small ? 900 : 1100,
        easing: "cubic-bezier(.45,0,.3,1)",
      });
      const current = { el, anim };
      pulse = current;
      anim.onfinish = () => {
        if (pulse !== current) return;
        pulse = null;
        arrive();
      };
    };
    const hold = (reason: string, on: boolean) => {
      why[reason] = on;
      const now = Object.values(why).some(Boolean);
      if (now === held) return;
      held = now;
      if (now) {
        restPause();
        if (phase === "pulse" || phase === "wake") {
          stop(wakeTimer);
          pulseFade();
          cards.forEach((card) => card.classList.remove("is-waking"));
          phase = "idle";
        }
      } else if (phase === "idle") {
        restStart(REST);
      } else {
        restResume();
      }
    };
    const user = (target: number) => {
      if (!go(target) || !live) return;
      restStop();
      stop(wakeTimer);
      stop(turnTimer);
      pulseFade();
      cards.forEach((card) => card.classList.remove("is-waking"));
      glow(front, 300, true);
      restStart(REST);
    };

    cards.forEach((card, i) => {
      card.addEventListener(
        "click",
        (e) => {
          if (
            card.getAttribute("data-slot") === "0" ||
            e.button !== 0 ||
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey
          ) {
            return;
          }
          e.preventDefault();
          user(i);
        },
        { signal },
      );
    });
    dots.forEach((dot, i) => dot.addEventListener("click", () => user(i), { signal }));

    let swipe: { id: number; x: number; y: number } | null = null;
    let swiped = 0;
    let touchTimer = 0;
    const onCard = (target: EventTarget | null, selector: string) =>
      target instanceof Element && !!target.closest(selector);
    fan.addEventListener(
      "pointerdown",
      (e) => {
        if (e.pointerType === "mouse") return;
        stop(touchTimer);
        hold("touch", true);
        swipe = onCard(e.target, "[data-fan-card]")
          ? { id: e.pointerId, x: e.clientX, y: e.clientY }
          : null;
      },
      { signal },
    );
    fan.addEventListener(
      "pointermove",
      (e) => {
        if (!swipe || swipe.id !== e.pointerId) return;
        const dx = e.clientX - swipe.x;
        const dy = e.clientY - swipe.y;
        if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          swipe = null;
          swiped = Date.now();
          user(front + (dx < 0 ? 1 : -1));
        }
      },
      { signal },
    );
    const release = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      swipe = null;
      stop(touchTimer);
      touchTimer = later(() => hold("touch", false), 1600);
    };
    fan.addEventListener("pointerup", release, { signal });
    fan.addEventListener("pointercancel", release, { signal });
    fan.addEventListener(
      "click",
      (e) => {
        if (swiped && Date.now() - swiped < 700) {
          swiped = 0;
          e.preventDefault();
          e.stopPropagation();
        }
      },
      { capture: true, signal },
    );

    paint(0);

    if (live) {
      fan.classList.add("is-circuit");
      fan.addEventListener(
        "pointerover",
        (e) => {
          if (e.pointerType !== "mouse") return;
          hold("hover", onCard(e.target, "[data-fan-card], [data-fan-dot]"));
        },
        { signal },
      );
      fan.addEventListener(
        "pointerleave",
        (e) => {
          if (e.pointerType === "mouse") hold("hover", false);
        },
        { signal },
      );
      fan.addEventListener(
        "focusin",
        (e) => {
          hold("focus", e.target instanceof Element ? e.target.matches(":focus-visible") : true);
        },
        { signal },
      );
      fan.addEventListener(
        "focusout",
        (e) => {
          if (!(e.relatedTarget instanceof Node) || !fan.contains(e.relatedTarget)) {
            hold("focus", false);
          }
        },
        { signal },
      );
      document.addEventListener("visibilitychange", () => hold("hidden", document.hidden), {
        signal,
      });
      hold("hidden", document.hidden);
      restStart(1500);
    }

    const seen = new IntersectionObserver((entries) => {
      const away = !entries[entries.length - 1]?.isIntersecting;
      boardSignal?.classList.toggle("is-idle", away);
      if (live) hold("offscreen", away);
    });
    seen.observe(fan);
    observers.push(seen);
  }

  const bus = root.querySelector<HTMLElement>("[data-band-bus]");
  if (bus) {
    const seen = new IntersectionObserver((entries) => {
      bus.classList.toggle("is-idle", !entries[entries.length - 1]?.isIntersecting);
    });
    seen.observe(bus);
    observers.push(seen);
  }

  return () => {
    listeners.abort();
    observers.forEach((o) => o.disconnect());
    timers.forEach((id) => window.clearTimeout(id));
    timers.clear();
    root.getAnimations({ subtree: true }).forEach((a) => {
      if (!(a instanceof CSSAnimation)) a.cancel();
    });
    root.querySelectorAll(".nx-fan-outline").forEach((el) => el.remove());
    cards.forEach((card) => card.classList.remove("is-coming", "is-wrapping", "is-waking"));
  };
}
