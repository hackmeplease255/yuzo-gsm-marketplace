import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { useImeiServices } from "../hooks/use-imei-services";
import { ALL_CATEGORIES } from "../imei-service.types";
import { ImeiServiceSearch } from "./ImeiServiceSearch";
import { ImeiCategoryFilter } from "./ImeiCategoryFilter";
import { ImeiServiceGrid } from "./ImeiServiceGrid";
import { ImeiServiceEmptyState } from "./ImeiServiceEmptyState";
import styles from "../styles/ImeiServicePage.module.css";

/** Dedicated IMEI / SN service catalogue page. */
export function ImeiServicePage() {
  const { market } = useMarket();
  const state = useImeiServices();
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
              <span>IMEI / SN Service</span>
            </nav>
            <h1 className={styles["title"]}>IMEI / SN Service</h1>
            <p className={styles["subtitle"]}>
              Find unlocking, passcode erase, FRP and network services by IMEI or serial number.
            </p>
          </div>
          <span className={styles["totalPill"]}>
            {state.totalServices} {state.totalServices === 1 ? "service" : "services"} listed
          </span>
        </div>

        <section className={styles["toolbar"]} aria-label="Search and filter IMEI services">
          <ImeiServiceSearch value={state.query} onChange={state.setQuery} />
          <ImeiCategoryFilter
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
          <ImeiServiceEmptyState
            query={state.query}
            categoryLabel={selectedCategory}
            hasFilters={hasFilters}
            hasCatalogue={state.totalServices > 0}
            onClear={state.clearFilters}
          />
        ) : (
          <>
            <ImeiServiceGrid services={state.services} market={market} />
            {state.hasMore && (
              <div className={styles["moreWrap"]}>
                <button
                  type="button"
                  className={styles["moreButton"]}
                  onClick={state.showMore}
                  disabled={state.isLoadingMore}
                  aria-controls="imei-service-grid"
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
