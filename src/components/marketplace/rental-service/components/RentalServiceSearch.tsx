import { Search, X } from "lucide-react";
import type { RentalServiceSearchProps } from "../rental-service.types";
import styles from "../styles/RentalServicePage.module.css";

/** Search field for the Tool Rental catalogue. Matches while typing. */
export function RentalServiceSearch({ value, onChange }: RentalServiceSearchProps) {
  return (
    <div className={styles["field"]}>
      <label className={styles["fieldLabel"]} htmlFor="rental-service-search">
        Search
      </label>
      <div className={styles["searchBox"]}>
        <Search className={styles["searchIcon"]} size={17} aria-hidden="true" />
        <input
          id="rental-service-search"
          type="search"
          className={styles["searchInput"]}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Service name, model, rental..."
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          aria-label="Search rental and tool services"
        />
        {value && (
          <button
            type="button"
            className={styles["searchClear"]}
            onClick={() => onChange("")}
            aria-label="Clear search"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
