import styles from "../styles/LicensesServicePage.module.css";

/** Placeholder cards shown while the route loader fetches the catalogue. */
export function LicensesServiceSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className={styles["grid"]}
      role="status"
      aria-live="polite"
      aria-label="Loading Licenses & Credits services"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={styles["skeletonCard"]} aria-hidden="true">
          <span className={styles["skeletonThumb"]} />
          <span className={styles["skeletonBody"]}>
            <i className={styles["skeletonLineWide"]} />
            <i className={styles["skeletonLine"]} />
            <i className={styles["skeletonLineShort"]} />
            <span className={styles["skeletonFoot"]}>
              <i className={styles["skeletonPill"]} />
              <i className={styles["skeletonPillSmall"]} />
            </span>
          </span>
        </div>
      ))}
      <span className={styles["srOnly"]}>Loading Licenses & Credits services…</span>
    </div>
  );
}

/** Route-level pending view: page background and skeleton cards. */
export function LicensesServicePending() {
  return (
    <div className={styles["page"]}>
      <div className={`container ${styles["shell"]}`}>
        <div className={styles["intro"]}>
          <div>
            <h1 className={styles["title"]}>Licenses & Credits</h1>
            <p className={styles["subtitle"]}>Loading the Licenses & Credits catalogue…</p>
          </div>
        </div>
        <LicensesServiceSkeleton count={9} />
      </div>
    </div>
  );
}
