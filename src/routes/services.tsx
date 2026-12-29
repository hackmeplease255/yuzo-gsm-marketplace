import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ServiceCard } from "@/components/marketplace/other-features/service-card";
import { PageError, PageNotFound } from "@/components/marketplace/other-features/route-state";
import { servicesQuery } from "@/lib/queries";
import { categories, head } from "@/lib/marketplace";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
export const Route = createFileRoute("/services")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { category?: string; q?: string; sort?: string } => ({
    ...(typeof s["category"] === "string" ? { category: s["category"] } : {}),
    ...(typeof s["q"] === "string" ? { q: s["q"] } : {}),
    ...(typeof s["sort"] === "string" ? { sort: s["sort"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () =>
    head(
      "Explore GSM Services",
      "Browse IMEI unlocking, GSM tool rental, licenses, credits and firmware on TECHFIX UNLOCKER HUB.",
    ),
  component: Services,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});
function Services() {
  const { data } = useSuspenseQuery(servicesQuery);
  const { market } = useMarket();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/services" });
  let filtered = data.filter(
    (s) =>
      (!search.category || s.category === search.category) &&
      (!search.q || s.name.toLowerCase().includes(search.q.toLowerCase())),
  );
  if (search.sort === "price") filtered = [...filtered].sort((a, b) => a.price - b.price);
  else if (search.sort === "popular")
    filtered = [...filtered].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
  return (
    <div className="container page-content">
      <div className="page-intro">
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <ChevronRight size={12} /> Services
        </div>
        <p className="section-eyebrow">THE RIGHT TOOL. THE RIGHT PRICE.</p>
        <h1>Explore our services</h1>
        <p>Professional GSM solutions, all in one place.</p>
      </div>
      <div className="catalogue-toolbar">
        <div className="filter-pills">
          <Button
            variant={!search.category ? "default" : "ghost"}
            onClick={() => {
              const { category, ...rest } = search;
              void navigate({ search: rest });
            }}
          >
            All services
          </Button>
          {categories.map((c) => (
            <Button
              key={c.id}
              variant={search.category === c.id ? "default" : "ghost"}
              onClick={() => void navigate({ search: { ...search, category: c.id } })}
            >
              {c.name}
            </Button>
          ))}
        </div>
        <label className="search-field">
          <Search />
          <input
            aria-label="Search services"
            placeholder="Search for a service…"
            value={search.q ?? ""}
            onChange={(e) => void navigate({ search: { ...search, q: e.target.value } })}
          />
        </label>
      </div>
      <div className="section-head">
        <span className="text-muted-foreground text-xs">{filtered.length} services</span>
        <select
          aria-label="Sort services"
          className="plain-select max-w-40"
          value={search.sort ?? "name"}
          onChange={(e) => void navigate({ search: { ...search, sort: e.target.value } })}
        >
          <option value="name">Name A–Z</option>
          <option value="price">Price: low to high</option>
          <option value="popular">Most popular</option>
        </select>
      </div>
      <div className="product-grid">
        {filtered.map((s) => (
          <ServiceCard key={s.id} service={s} market={market} />
        ))}
      </div>
      {filtered.length === 0 && <div className="orders-empty">No services match your search.</div>}
    </div>
  );
}
