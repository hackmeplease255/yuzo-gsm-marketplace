import { RotateCcw, SearchX } from "lucide-react";
import styles from "../styles/LicensesServicePage.module.css";

type LicensesServiceEmptyStateProps = {
  query: string;
  categoryLabel: string | null;
  hasFilters: boolean;
  hasCatalogue: boolean;
  onClear: () => void;
};

/** Helpful message when no Licenses & Credits service matches the active filters. */
export function LicensesServiceEmptyState({
  query,
  categoryLabel,
  hasFilters,
  hasCatalogue,
  onClear,
}: LicensesServiceEmptyStateProps) {
  const hasQuery = query.trim().length > 0;
  return (
    <div className={styles["empty"]} role="status">
      <span className={styles["emptyIcon"]} aria-hidden="true">
        <SearchX size={26} />
      </span>
      {hasCatalogue ? (
        <>
          <h2 className={styles["emptyTitle"]}>No Licenses & Credits services match your filters</h2>
          <p className={styles["emptyText"]}>
            {hasQuery && categoryLabel
              ? `Nothing matches "${query.trim()}" in ${categoryLabel}.`
              : hasQuery
                ? `Nothing matches "${query.trim()}".`
                : `No services are listed in ${categoryLabel ?? "this category"}.`}{" "}
            Try a shorter keyword such as license, credit, activation or tool.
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
          <h2 className={styles["emptyTitle"]}>No Licenses & Credits services are listed yet</h2>
          <p className={styles["emptyText"]}>
            The catalogue has no Licenses & Credits services available right now. Check back
            later or contact support for help.
          </p>
        </>
      )}
    </div>
  );
}
