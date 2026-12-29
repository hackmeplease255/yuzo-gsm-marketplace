import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { useMarket } from "@/components/marketplace/other-features/market-provider";
import { useRentalServices } from "../hooks/use-rental-services";
import { ALL_CATEGORIES } from "../rental-service.types";
import { RentalServiceSearch } from "./RentalServiceSearch";
import { RentalCategoryFilter } from "./RentalCategoryFilter";
import { RentalServiceGrid } from "./RentalServiceGrid";
import { RentalServiceEmptyState } from "./RentalServiceEmptyState";
import styles from "../styles/RentalServicePage.module.css";

/** Dedicated Tool Rental catalogue page. */
export function RentalServicePage() {
  const { market } = useMarket();
  const state = useRentalServices();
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
              <span>Tool Rental</span>
            </nav>
            <h1 className={styles["title"]}>Tool Rental</h1>
            <p className={styles["subtitle"]}>
              Rent powerful GSM tools only when you need them.
            </p>
          </div>
          <span className={styles["totalPill"]}>
            {state.totalServices} {state.totalServices === 1 ? "service" : "services"} listed
          </span>
        </div>

        <section className={styles["toolbar"]} aria-label="Search and filter Tool Rental services">
          <RentalServiceSearch value={state.query} onChange={state.setQuery} />
          <RentalCategoryFilter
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
          <RentalServiceEmptyState
            query={state.query}
            categoryLabel={selectedCategory}
            hasFilters={hasFilters}
            hasCatalogue={state.totalServices > 0}
            onClear={state.clearFilters}
          />
        ) : (
          <>
            <RentalServiceGrid services={state.services} market={market} />
            {state.hasMore && (
              <div className={styles["moreWrap"]}>
                <button
                  type="button"
                  className={styles["moreButton"]}
                  onClick={state.showMore}
                  disabled={state.isLoadingMore}
                  aria-controls="rental-service-grid"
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
