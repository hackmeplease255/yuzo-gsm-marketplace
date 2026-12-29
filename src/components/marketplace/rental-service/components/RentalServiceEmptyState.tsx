import { RotateCcw, SearchX } from "lucide-react";
import styles from "../styles/RentalServicePage.module.css";

type RentalServiceEmptyStateProps = {
  query: string;
  categoryLabel: string | null;
  hasFilters: boolean;
  hasCatalogue: boolean;
  onClear: () => void;
};

/** Helpful message when no Tool Rental service matches the active filters. */
export function RentalServiceEmptyState({
  query,
  categoryLabel,
  hasFilters,
  hasCatalogue,
  onClear,
}: RentalServiceEmptyStateProps) {
  const hasQuery = query.trim().length > 0;
  return (
    <div className={styles["empty"]} role="status">
      <span className={styles["emptyIcon"]} aria-hidden="true">
        <SearchX size={26} />
      </span>
      {hasCatalogue ? (
        <>
          <h2 className={styles["emptyTitle"]}>No Tool Rental services match your filters</h2>
          <p className={styles["emptyText"]}>
            {hasQuery && categoryLabel
              ? `Nothing matches "${query.trim()}" in ${categoryLabel}.`
              : hasQuery
                ? `Nothing matches "${query.trim()}".`
                : `No services are listed in ${categoryLabel ?? "this category"}.`}{" "}
            Try a shorter keyword such as rental, tool, TSM or unlock.
          </p>
          {hasFilters && (
            <button type="button" className={styles["emptyButton"]} onClick={onClear}>
              <RotateCcw size={15} aria-hidden="true" />
              Clear search and filters
            </button>
          )}
        </>
      ) : (
        <>
          <h2 className={styles["emptyTitle"]}>No Tool Rental services are listed yet</h2>
          <p className={styles["emptyText"]}>
            The catalogue has no Tool Rental services available right now. Check back
            later or contact support for help.
          </p>
        </>
      )}
    </div>
  );
}
