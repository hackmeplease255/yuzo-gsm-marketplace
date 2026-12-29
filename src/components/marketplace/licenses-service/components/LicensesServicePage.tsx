import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { useLicensesServices } from "../hooks/use-licenses-services";
import { ALL_CATEGORIES } from "../licenses-service.types";
import { LicensesServiceSearch } from "./LicensesServiceSearch";
import { LicensesCategoryFilter } from "./LicensesCategoryFilter";
import { LicensesServiceGrid } from "./LicensesServiceGrid";
import { LicensesServiceEmptyState } from "./LicensesServiceEmptyState";
import styles from "../styles/LicensesServicePage.module.css";

/** Dedicated Licenses & Credits catalogue page. */
export function LicensesServicePage() {
  const { market } = useMarket();
  const state = useLicensesServices();
  const selectedCategory =
    state.categoryId === ALL_CATEGORIES
      ? null
      : (state.categories.find((category) => category.id === state.categoryId)?.label ?? null);
  const hasFilters = state.query.trim().length > 0 || state.categoryId !== ALL_CATEGORIES;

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
              <span>Licenses & Credits</span>
            </nav>
            <h1 className={styles["title"]}>Licenses & Credits</h1>
            <p className={styles["subtitle"]}>
              Browse tool licenses, credits and activation services.
            </p>
          </div>
          <span className={styles["totalPill"]}>
            {state.totalServices} {state.totalServices === 1 ? "service" : "services"} listed
          </span>
        </div>

        <section className={styles["toolbar"]} aria-label="Search and filter Licenses & Credits services">
          <LicensesServiceSearch value={state.query} onChange={state.setQuery} />
          <LicensesCategoryFilter
            categories={state.categories}
            totalCount={state.totalServices}
            value={state.categoryId}
            onChange={state.setCategoryId}
          />
        </section>

        <div className={styles["metaRow"]}>
          <span className={styles["resultCount"]} role="status" aria-live="polite">
            Showing {state.services.length} of {state.totalCount}{" "}
            {state.totalCount === 1 ? "service" : "services"}
          </span>
          {hasFilters && (
            <button type="button" className={styles["clearButton"]} onClick={state.clearFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              Clear filters
            </button>
          )}
        </div>

        {state.filtered.length === 0 ? (
          <LicensesServiceEmptyState
            query={state.query}
            categoryLabel={selectedCategory}
            hasFilters={hasFilters}
            hasCatalogue={state.totalServices > 0}
            onClear={state.clearFilters}
          />
        ) : (
          <>
            <LicensesServiceGrid services={state.services} market={market} />
            {state.hasMore && (
              <div className={styles["moreWrap"]}>
                <button
                  type="button"
                  className={styles["moreButton"]}
                  onClick={state.showMore}
                  disabled={state.isLoadingMore}
                  aria-controls="licenses-service-grid"
                >
                  {state.isLoadingMore ? (
                    <>
                      <Loader2 className={styles["spinner"]} size={16} aria-hidden="true" />
                      Loading more…
                    </>
                  ) : (
                    <>
                      Show more
                      <span className={styles["moreCount"]}>{state.remaining} more</span>
                      <ChevronDown size={15} aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
