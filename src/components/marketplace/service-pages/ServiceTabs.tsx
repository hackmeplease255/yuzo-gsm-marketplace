import { useState, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import type { Service } from "@/lib/marketplace";
import { formatMarketPrice, type Market } from "@/lib/markets";
import { productHighlights } from "./servicePage.logic";
import type { ServicePageTab, ToolProfile } from "./types";
import { cx } from "./classNames";

const TABS: ServicePageTab[] = ["overview", "features", "brands"];

function TabButton({
  tab,
  active,
  count,
  onSelect,
  onKeyDown,
}: {
  tab: ServicePageTab;
  active: boolean;
  count?: number;
  onSelect: (tab: ServicePageTab) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>, tab: ServicePageTab) => void;
}) {
  const label = tab === "overview" ? "Overview" : tab === "features" ? "Features" : "Brands";
  return (
    <button
      type="button"
      role="tab"
      id={`tab-${tab}`}
      aria-selected={active}
      aria-controls={`panel-${tab}`}
      tabIndex={active ? 0 : -1}
      className={cx("tab", active && "tabActive")}
      onClick={() => onSelect(tab)}
      onKeyDown={(event) => onKeyDown(event, tab)}
    >
      <span className={cx("tabDot")} aria-hidden="true" />
      {label}
      {typeof count === "number" && <span className={cx("tabCount")}>{count}</span>}
    </button>
  );
}

export function ServiceTabs({
  service,
  profile,
  brandServices,
  market,
}: {
  service: Service;
  profile: ToolProfile;
  brandServices: Service[];
  market: Market;
}) {
  const [tab, setTab] = useState<ServicePageTab>("overview");
  const reduced = useReducedMotion();

  const highlights = productHighlights(service);
  const features = [...profile.features];
  if (service.requires_imei) {
    features.push("Valid IMEI or serial number required before fulfilment.");
  }
  const otherBrandServices = brandServices.filter((item) => item.slug !== service.slug);

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, current: ServicePageTab) {
    const index = TABS.indexOf(current);
    let next: ServicePageTab | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = TABS[(index + 1) % TABS.length]!;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = TABS[(index - 1 + TABS.length) % TABS.length]!;
    } else if (event.key === "Home") {
      next = TABS[0]!;
    } else if (event.key === "End") {
      next = TABS[TABS.length - 1]!;
    }
    if (next) {
      event.preventDefault();
      setTab(next);
      document.getElementById(`tab-${next}`)?.focus();
    }
  }

  return (
    <>
      <div className={cx("tablist")} role="tablist" aria-label="Service description tabs">
        <TabButton tab="overview" active={tab === "overview"} onSelect={setTab} onKeyDown={onTabKeyDown} />
        <TabButton
          tab="features"
          active={tab === "features"}
          count={features.length}
          onSelect={setTab}
          onKeyDown={onTabKeyDown}
        />
        <TabButton
          tab="brands"
          active={tab === "brands"}
          count={profile.brands.length}
          onSelect={setTab}
          onKeyDown={onTabKeyDown}
        />
      </div>

      <motion.div
        key={tab}
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        className={cx("panel")}
        initial={reduced ? false : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduced ? 0 : 0.2, ease: "easeOut" }}
      >
        {tab === "overview" && (
          <div className={cx("panelInner")}>
            <div className={cx("highlightGrid")}>
              {highlights.map((item) => (
                <div key={item.label} className={cx("highlightTile")}>
                  <span className={cx("highlightLabel")}>{item.label}</span>
                  <span className={cx("highlightValue")}>{item.value}</span>
                </div>
              ))}
            </div>
            <p className={cx("overviewText")}>{profile.overview}</p>
          </div>
        )}

        {tab === "features" && (
          <ul className={cx("featureList")}>
            {features.map((feature, i) => (
              <li key={i} className={cx("featureItem")}>
                <CheckCircle2 size={16} aria-hidden="true" className={cx("featureCheck")} />
                {feature}
              </li>
            ))}
          </ul>
        )}

        {tab === "brands" && (
          <div className={cx("panelInner")}>
            <div>
              <p className={cx("brandSectionTitle")}>Supported device brands</p>
              <div className={cx("brandGrid")}>
                {profile.brands.map((brand, i) => (
                  <span key={i} className={cx("brandChip")}>
                    {brand}
                  </span>
                ))}
              </div>
            </div>

            {otherBrandServices.length > 0 && (
              <div>
                <p className={cx("brandSectionTitle")}>More {service.brand} services</p>
                <ul className={cx("brandServiceList")}>
                  {otherBrandServices.map((item) => (
                    <li key={item.id}>
                      <Link
                        to="/services/$slug"
                        params={{ slug: item.slug }}
                        className={cx("brandServiceItem")}
                      >
                        <span className={cx("brandServiceName")}>{item.name}</span>
                        <span className={cx("brandServicePrice")}>
                          {formatMarketPrice(item.price, market)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </>
  );
}
