import { useMemo, type MouseEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  KeyRound,
  Layers,
  RotateCcw,
  Search,
  Smartphone,
  X,
  type LucideIcon,
} from "lucide-react";
import { orderStatsQuery, servicesQuery } from "@/lib/queries";
import { categories as topCategories, categoryLabel, isVerifiedService } from "@/lib/marketplace";
import { formatMarketPrice, type Market } from "@/lib/markets";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import {
  shouldOpenQuickOrder,
  useQuickOrder,
} from "@/components/marketplace/home-page/quick-order";
import type { Service } from "@/lib/marketplace";
import styles from "./styles/ServiceCataloguePage.module.css";

export type ServiceCatalogueSearch = {
  category?: string | undefined;
  q?: string | undefined;
  sort?: string | undefined;
};

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  imei: Smartphone,
  licenses: KeyRound,
  rental: Layers,
  files: FolderOpen,
};

function deliveryBars(deliveryTime: string) {
  const text = deliveryTime.toLowerCase();
  if (text.includes("instant")) return 4;
  if (text.includes("min")) return 3;
  if (text.includes("hour") || text.includes("hr") || /\d\s*h\b/.test(text)) return 2;
  return 1;
}

function splitPriceLabel(formatted: string) {
  const trimmed = formatted.trim();
  const index = trimmed.lastIndexOf(" ");
  if (index === -1) return { amount: trimmed, currency: "" };
  return { amount: trimmed.slice(0, index), currency: trimmed.slice(index + 1) };
}

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function matchesQuery(service: Service, query: string) {
  const needle = normalizeText(query);
  if (!needle) return true;
  const haystack = normalizeText(
    [
      service.name,
      service.brand,
      service.description ?? "",
      service.slug,
      service.delivery_time,
      categoryLabel(service.category) ?? service.category,
    ].join(" "),
  );
  return needle.split(" ").every((token) => haystack.includes(token));
}

function sortServices(list: Service[], sort: string | undefined) {
  if (sort === "price") return [...list].sort((a, b) => a.price - b.price);
  if (sort === "popular") return [...list].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function CatalogueCard({
  service,
  market,
  rank,
}: {
  service: Service;
  market: Market;
  rank?: number;
}) {
  const { openQuickOrder } = useQuickOrder();
  const verified = isVerifiedService(service);
  const bars = deliveryBars(service.delivery_time);
  const price = formatMarketPrice(service.price, market);
  const { amount, currency } = splitPriceLabel(price);

  function handleCardClick(event: MouseEvent<HTMLElement>) {
    if (!shouldOpenQuickOrder(event, true)) return;
    event.preventDefault();
    openQuickOrder(service);
  }

  return (
    <article
      className={`${styles["card"]}${service.available ? "" : ` ${styles["cardUnavailable"]}`}`}
    >
      {rank && (
        <span className={styles["rankBadge"]} aria-label={`Rank ${rank}`}>
          {rank}
        </span>
      )}
      <Link
        to="/services/$slug"
        params={{ slug: service.slug }}
        className={styles["cardLink"]}
        onClick={handleCardClick}
        aria-label={`${service.name}${service.available ? "" : " (unavailable)"} — open quick order`}
        data-service-slug={service.slug}
      >
        <div className={styles["thumb"]} aria-hidden="true">
          <ProductArt
            brand={service.brand}
            artworkUrl={service.artwork_url ?? undefined}
            brandLogoUrl={service.brand_logo_url ?? undefined}
          />
        </div>
        <div className={styles["cardBody"]}>
          <h3 className={styles["cardName"]} title={service.name}>
            <span className={styles["cardNameText"]}>{service.name}</span>
            {verified && (
              <BadgeCheck className={styles["verified"]} size={15} aria-label="Verified service" />
            )}
          </h3>
          <div className={styles["cardFoot"]}>
            <span className={styles["delivery"]}>
              <span className={styles["bars"]} aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => (
                  <i key={bar} className={bar <= bars ? styles["barOn"] : styles["barOff"]} />
                ))}
              </span>
              <span className={styles["deliveryText"]}>{service.delivery_time}</span>
            </span>
            {!service.available && (
              <span className={styles["statusOff"]} title="Currently unavailable">
                <i aria-hidden="true" />
                <span className={styles["statusText"]}>Unavailable</span>
              </span>
            )}
            <span className={styles["leader"]} aria-hidden="true" />
            <span className={styles["price"]}>
              <strong>{amount}</strong>
              {currency && <small>{currency}</small>}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function ServiceCataloguePage({ search }: { search: ServiceCatalogueSearch }) {
  const { data } = useSuspenseQuery(servicesQuery);
  const { data: orderStats } = useSuspenseQuery(orderStatsQuery);
  const { market } = useMarket();
  const navigate = useNavigate({ from: "/services" });
  const selectedCategory = search.category || "all";
  const query = search.q ?? "";

  const groups = useMemo(() => {
    const known = topCategories.map((category) => ({
      id: category.id as string,
      label: category.name as string,
    }));
    const extras = Array.from(new Set(data.map((service) => service.category)))
      .filter((id) => !known.some((category) => category.id === id))
      .map((id) => ({ id, label: categoryLabel(id) ?? id }));
    return [...known, ...extras]
      .map((category) => ({
        ...category,
        all: data.filter((service) => service.category === category.id),
      }))
      .filter((category) => category.all.length > 0);
  }, [data]);

  const visibleGroups = useMemo(
    () =>
      groups
        .filter((group) => selectedCategory === "all" || group.id === selectedCategory)
        .map((group) => {
          const matches = group.all.filter((service) => matchesQuery(service, query));
          return { ...group, services: sortServices(matches, search.sort) };
        })
        .filter((group) => group.services.length > 0),
    [groups, query, search.sort, selectedCategory],
  );

  const totalCount = visibleGroups.reduce((sum, group) => sum + group.services.length, 0);
  const hasFilters = query.trim().length > 0 || selectedCategory !== "all";

  // Real order volume first, then the administrator's real service rank.
  const popular = useMemo(() => {
    const available = data.filter((service) => service.available);
    const hasOrderData = available.some((service) => (orderStats[service.id] ?? 0) > 0);
    return [...available]
      .sort((a, b) => {
        if (hasOrderData) {
          const diff = (orderStats[b.id] ?? 0) - (orderStats[a.id] ?? 0);
          if (diff !== 0) return diff;
        }
        const rankDiff = (a.rank ?? 999) - (b.rank ?? 999);
        if (rankDiff !== 0) return rankDiff;
        return Date.parse(b.created_at) - Date.parse(a.created_at) || a.name.localeCompare(b.name);
      })
      .slice(0, 4);
  }, [data, orderStats]);

  function updateSearch(patch: {
    [K in keyof ServiceCatalogueSearch]?: ServiceCatalogueSearch[K] | undefined;
  }) {
    const next: ServiceCatalogueSearch = { ...search, ...patch };
    const clean: { category?: string; q?: string; sort?: string } = {};
    if (next.category) clean.category = next.category;
    if (next.q) clean.q = next.q;
    if (next.sort) clean.sort = next.sort;
    void navigate({ search: clean, replace: true });
  }

  return (
    <div className={styles["page"]}>
      <div className={`container ${styles["shell"]}`}>
        <div className={styles["intro"]}>
          <div>
            <nav className={styles["crumbs"]} aria-label="Breadcrumb">
              <Link to="/" className={styles["crumbLink"]}>
                Home
              </Link>
              <ChevronRight size={11} aria-hidden="true" />
              <span>Services</span>
            </nav>
            <h1 className={styles["title"]}>Explore our services</h1>
            <p className={styles["subtitle"]}>
              IMEI unlocking, tool rentals, licenses, credits and files in one catalogue.
            </p>
          </div>
          <span className={styles["totalPill"]}>
            {totalCount} {totalCount === 1 ? "service" : "services"} listed
          </span>
        </div>

        <section className={styles["toolbar"]} aria-label="Search and filter services">
          <div className={styles["field"]}>
            <label className={styles["fieldLabel"]} htmlFor="service-catalogue-search">
              Search
            </label>
            <div className={styles["searchBox"]}>
              <Search className={styles["searchIcon"]} size={17} aria-hidden="true" />
              <input
                id="service-catalogue-search"
                type="search"
                className={styles["searchInput"]}
                value={query}
                onChange={(event) => updateSearch({ q: event.target.value })}
                placeholder="Service name, brand, model..."
                autoComplete="off"
                spellCheck={false}
                maxLength={120}
                aria-label="Search all services"
              />
              {query && (
                <button
                  type="button"
                  className={styles["searchClear"]}
                  onClick={() => updateSearch({ q: undefined })}
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className={styles["field"]}>
            <label className={styles["fieldLabel"]} htmlFor="service-catalogue-category">
              Category
            </label>
            <div className={styles["selectWrap"]}>
              <select
                id="service-catalogue-category"
                className={styles["select"]}
                value={selectedCategory}
                onChange={(event) =>
                  updateSearch({
                    category: event.target.value === "all" ? undefined : event.target.value,
                  })
                }
                aria-label="Filter by category"
              >
                <option value="all">All categories ({data.length})</option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.label} ({group.all.length})
                  </option>
                ))}
              </select>
              <ChevronDown className={styles["selectChevron"]} size={17} aria-hidden="true" />
            </div>
          </div>
        </section>

        <div className={styles["metaRow"]}>
          <span className={styles["resultCount"]} role="status" aria-live="polite">
            Showing {totalCount} of {data.length} {data.length === 1 ? "service" : "services"}
          </span>
          {hasFilters && (
            <button
              type="button"
              className={styles["clearButton"]}
              onClick={() => void navigate({ search: {}, replace: true })}
            >
              <RotateCcw size={13} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        {visibleGroups.length === 0 ? (
          <div className={styles["empty"]}>
            <span className={styles["emptyIcon"]}>
              <Search size={22} aria-hidden="true" />
            </span>
            <strong className={styles["emptyTitle"]}>No services match your search</strong>
            <p className={styles["emptyText"]}>Try a different service name, brand or category.</p>
            <button
              type="button"
              className={styles["emptyButton"]}
              onClick={() => void navigate({ search: {}, replace: true })}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {visibleGroups.map((group) => {
              const Icon = CATEGORY_ICONS[group.id] ?? Layers;
              return (
                <section
                  key={group.id}
                  className={styles["group"]}
                  aria-labelledby={`service-group-${group.id}`}
                >
                  <div className={styles["groupHead"]}>
                    <h2 id={`service-group-${group.id}`} className={styles["groupTitle"]}>
                      <span className={styles["groupIcon"]} aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      {group.label}
                    </h2>
                    <span className={styles["groupCount"]}>
                      {group.services.length} {group.services.length === 1 ? "service" : "services"}
                    </span>
                  </div>
                  <div className={styles["grid"]}>
                    {group.services.map((service) => (
                      <CatalogueCard key={service.id} service={service} market={market} />
                    ))}
                  </div>
                </section>
              );
            })}
            {!hasFilters && popular.length > 0 && (
              <section className={styles["mostOrdered"]} aria-labelledby="most-ordered-title">
                <div className={styles["mostOrderedHead"]}>
                  <h2 id="most-ordered-title" className={styles["mostOrderedTitle"]}>
                    Most ordered services
                  </h2>
                  <Link
                    to="/services"
                    search={{ sort: "popular" }}
                    className={styles["mostOrderedLink"]}
                  >
                    View all
                  </Link>
                </div>
                <div className={`${styles["grid"]} ${styles["mostOrderedGrid"]}`}>
                  {popular.map((service, index) => (
                    <CatalogueCard
                      key={service.id}
                      service={service}
                      market={market}
                      rank={index + 1}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
