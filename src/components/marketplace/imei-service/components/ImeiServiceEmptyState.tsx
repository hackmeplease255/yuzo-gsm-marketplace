import { RotateCcw, SearchX } from "lucide-react";
import styles from "../styles/ImeiServicePage.module.css";

type ImeiServiceEmptyStateProps = {
  query: string;
  categoryLabel: string | null;
  hasFilters: boolean;
  hasCatalogue: boolean;
  onClear: () => void;
};

/** Helpful message when no IMEI service matches the active filters. */
export function ImeiServiceEmptyState({
  query,
  categoryLabel,
  hasFilters,
  hasCatalogue,
  onClear,
}: ImeiServiceEmptyStateProps) {
  const hasQuery = query.trim().length > 0;
  return (
    <div className={styles["empty"]} role="status">
      <span className={styles["emptyIcon"]} aria-hidden="true">
        <SearchX size={26} />
      </span>
      {hasCatalogue ? (
        <>
          <h2 className={styles["emptyTitle"]}>No IMEI / SN services match your filters</h2>
          <p className={styles["emptyText"]}>
            {hasQuery && categoryLabel
              ? `Nothing matches "${query.trim()}" in ${categoryLabel}.`
              : hasQuery
                ? `Nothing matches "${query.trim()}".`
                : `No services are listed in ${categoryLabel ?? "this category"}.`}{" "}
            Try a shorter keyword such as FRP, iPhone, Samsung, IMEI or serial.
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
          <h2 className={styles["emptyTitle"]}>No IMEI / SN services are listed yet</h2>
          <p className={styles["emptyText"]}>
            The catalogue has no IMEI or serial number services available right now. Check back
            later or contact support for help.
          </p>
        </>
      )}
    </div>
  );
}
