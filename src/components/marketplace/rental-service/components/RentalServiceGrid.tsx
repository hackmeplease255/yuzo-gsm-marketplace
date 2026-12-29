import { RentalServiceCard } from "./RentalServiceCard";
import type { RentalServiceGridProps } from "../rental-service.types";
import styles from "../styles/RentalServicePage.module.css";

/** Three columns on desktop, two on tablet and one on mobile. */
export function RentalServiceGrid({ services, market }: RentalServiceGridProps) {
  return (
    <div className={styles["grid"]} id="rental-service-grid">
      {services.map((service) => (
        <RentalServiceCard key={service.id} service={service} market={market} />
      ))}
    </div>
  );
}
