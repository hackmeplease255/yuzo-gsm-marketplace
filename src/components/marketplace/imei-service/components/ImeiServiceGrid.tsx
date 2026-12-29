import { ImeiServiceCard } from "./ImeiServiceCard";
import type { ImeiServiceGridProps } from "../imei-service.types";
import styles from "../styles/ImeiServicePage.module.css";

/** Three columns on desktop, two on tablet and one on mobile. */
export function ImeiServiceGrid({ services, market }: ImeiServiceGridProps) {
  return (
    <div className={styles["grid"]} id="imei-service-grid">
      {services.map((service) => (
        <ImeiServiceCard key={service.id} service={service} market={market} />
      ))}
    </div>
  );
}
