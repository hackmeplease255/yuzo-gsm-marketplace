import styles from "../styles/ImeiServicePage.module.css";

/** Placeholder cards shown while the route loader fetches the catalogue. */
export function ImeiServiceSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className={styles["grid"]}
      role="status"
      aria-live="polite"
      aria-label="Loading IMEI services"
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
      <span className={styles["srOnly"]}>Loading IMEI services…</span>
    </div>
  );
}

/** Route-level pending view: page background and skeleton cards. */
export function ImeiServicePending() {
  return (
    <div className={styles["page"]}>
      <div className={`container ${styles["shell"]}`}>
        <div className={styles["intro"]}>
          <div>
            <h1 className={styles["title"]}>IMEI / SN Service</h1>
            <p className={styles["subtitle"]}>Loading the IMEI / SN catalogue…</p>
          </div>
        </div>
        <ImeiServiceSkeleton count={9} />
      </div>
    </div>
  );
}
