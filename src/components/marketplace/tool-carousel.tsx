import { type CSSProperties, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

// Logo crops match the reference dock: each logo is placed inside a 42px bead.
const tools = [
  { name: "Xiaomi", src: "/brands/xiaomi.png", bg: "#2b2829", w: 44, h: 44, l: -1, t: -1 },
  { name: "AMT", src: "/brands/amt.png", bg: "#273a54", w: 40.2, h: 21.5, l: -0.5, t: 10.4 },
  { name: "UnlockTool", src: "/brands/unlocktool.png", bg: "#304264", w: 39.9, h: 8.1, l: 1, t: 17 },
  { name: "Phoenix", src: "/brands/phoenix.png", bg: "#2c405d", w: 35, h: 35, l: 3.5, t: 3.5 },
  { name: "DFT Pro", src: "/brands/dftpro.png", bg: "#314465", w: 36, h: 35.5, l: 3, t: 3.2 },
  { name: "MDM Fix", src: "/brands/mdmfix.png", bg: "#31445f", w: 36, h: 36, l: 3, t: 3 },
  { name: "TSM", src: "/brands/tsm.png", bg: "#263a56", w: 38.3, h: 38.3, l: 2.5, t: 1 },
];
const dockItems = [...tools, ...tools];
const DOCK_PERIOD = 64.88;

export function ToolDock() {
  const [paused, setPaused] = useState(false);
  const ToggleIcon = paused ? Play : Pause;

  return (
    <section className="tool-dock" aria-labelledby="toolDockTitle">
      <div className="footer-wrap tool-dock-inner">
        <div className="grid gap-[3px]">
          <div className="flex items-center gap-2">
            <strong id="toolDockTitle" className="text-[15px]">
              Your GSM tools
            </strong>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play tools carousel" : "Pause tools carousel"}
              className="tool-dock-toggle grid size-5 place-items-center rounded-full bg-footer-foreground/10 text-footer-muted transition-colors hover:bg-footer-foreground/20 hover:text-footer-foreground"
            >
              <ToggleIcon className="size-2.5" fill="currentColor" />
            </button>
          </div>
          <span className="text-xs leading-[1.35] text-footer-foreground/72">
            Licenses and activations available on TECHFIXUNLOCKER HUB.
          </span>
        </div>

        <div className={cn("tool-dock-rail", paused && "is-paused")}>
          <div
            className="tool-dock-viewport"
            tabIndex={0}
            aria-label="Animated list of available GSM tools"
          >
            <div className="tool-dock-track">
              {[0, 1, 2].map((group) => (
                <div key={group} className="tool-dock-group" aria-hidden={group > 0}>
                  {dockItems.map((tool, i) => {
                    const peak = DOCK_PERIOD * ((i + 0.5) / dockItems.length - 1.5);
                    const hidden = group > 0 || i >= tools.length;
                    return (
                      <figure
                        key={i}
                        className="tool-dock-item"
                        aria-hidden={hidden}
                        style={{ "--tool-dock-peak": `${peak.toFixed(2)}s` } as CSSProperties}
                      >
                        <span className="tool-dock-bead">
                          <span className="tool-dock-logo" style={{ backgroundColor: tool.bg }}>
                            <img
                              src={tool.src}
                              alt=""
                              width={180}
                              height={120}
                              loading="lazy"
                              decoding="async"
                              style={{ width: tool.w, height: tool.h, left: tool.l, top: tool.t }}
                            />
                          </span>
                        </span>
                        <figcaption>{tool.name}</figcaption>
                      </figure>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <span className="tool-dock-lens" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
