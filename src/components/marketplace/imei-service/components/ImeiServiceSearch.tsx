import { Search, X } from "lucide-react";
import type { ImeiServiceSearchProps } from "../imei-service.types";
import styles from "../styles/ImeiServicePage.module.css";

/** Search field for the IMEI / SN catalogue. Matches while typing. */
export function ImeiServiceSearch({ value, onChange }: ImeiServiceSearchProps) {
  return (
    <div className={styles["field"]}>
      <label className={styles["fieldLabel"]} htmlFor="imei-service-search">
        Search
      </label>
      <div className={styles["searchBox"]}>
        <Search className={styles["searchIcon"]} size={17} aria-hidden="true" />
        <input
          id="imei-service-search"
          type="search"
          className={styles["searchInput"]}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Service name, model, FRP, IMEI..."
          autoComplete="off"
          spellCheck={false}
          maxLength={120}
          aria-label="Search IMEI and serial number services"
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
