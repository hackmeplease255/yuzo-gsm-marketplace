import { type CSSProperties, useState } from "react";
import { Pause, Play } from "lucide-react";
import { BrandLogo, brandImageSrc } from "./product-art";

const tools = [
  { brand: "AMT", name: "AMT" },
  { brand: "UnlockTool", name: "UnlockTool" },
  { brand: "Phoenix", name: "Phoenix" },
  { brand: "TSM", name: "TSM Tool" },
  { brand: "EFT Pro", name: "EFT Pro" },
  { brand: "DFT Pro", name: "DFT Pro" },
  { brand: "Chimera", name: "Chimera" },
];
const dockItems = [...tools, ...tools];
const DOCK_PERIOD = 64.88;

function DockLogo({ brand }: { brand: string }) {
  const src = brandImageSrc(brand);
  if (src) return <img src={src} alt="" width={180} height={120} loading="lazy" decoding="async" />;
  return <BrandLogo brand={brand} />;
}

export function ToolDock() {
  const [paused, setPaused] = useState(false);
  const ToggleIcon = paused ? Play : Pause;

  return (
    <section className="tool-dock" aria-labelledby="toolDockTitle">
      <div className="footer-wrap tool-dock-inner">
        <div className="tool-dock-copy">
          <div className="tool-dock-title-row">
            <strong id="toolDockTitle" className="tool-dock-title">
              Your GSM tools
            </strong>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play tools carousel" : "Pause tools carousel"}
              className="tool-dock-toggle"
            >
              <ToggleIcon className="size-2.5" fill="currentColor" aria-hidden="true" />
            </button>
          </div>
          <span className="tool-dock-sub">
            Licenses and activations available on TECHFIXUNLOCKER HUB.
          </span>
        </div>

        <div className={`tool-dock-rail${paused ? " is-paused" : ""}`}>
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
                    return (
                      <figure
                        key={`${group}-${tool.brand}-${i}`}
                        className="tool-dock-item"
                        aria-hidden={group > 0}
                        style={{ "--tool-dock-peak": `${peak.toFixed(2)}s` } as CSSProperties}
                      >
                        <span className="tool-dock-bead">
                          <span className="tool-dock-logo">
                            <DockLogo brand={tool.brand} />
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
