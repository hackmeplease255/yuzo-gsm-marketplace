import { Search, X } from "lucide-react";
import type { LicensesServiceSearchProps } from "../licenses-service.types";
import styles from "../styles/LicensesServicePage.module.css";

/** Search field for the Licenses & Credits catalogue. Matches while typing. */
export function LicensesServiceSearch({ value, onChange }: LicensesServiceSearchProps) {
  return (
    <div className={styles["field"]}>
      <label className={styles["fieldLabel"]} htmlFor="licenses-service-search">
        Search
      </label>
      <div className={styles["searchBox"]}>
        <Search className={styles["searchIcon"]} size={17} aria-hidden="true" />
        <input
          id="licenses-service-search"
          type="search"
          className={styles["searchInput"]}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Service name, model, license..."
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          aria-label="Search license and credit services"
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
