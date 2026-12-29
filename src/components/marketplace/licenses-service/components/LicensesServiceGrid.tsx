import { LicensesServiceCard } from "./LicensesServiceCard";
import type { LicensesServiceGridProps } from "../licenses-service.types";
import styles from "../styles/LicensesServicePage.module.css";

/** Three columns on desktop, two on tablet and one on mobile. */
export function LicensesServiceGrid({ services, market }: LicensesServiceGridProps) {
  return (
    <div className={styles["grid"]} id="licenses-service-grid">
      {services.map((service) => (
        <LicensesServiceCard key={service.id} service={service} market={market} />
      ))}
    </div>
  );
}
