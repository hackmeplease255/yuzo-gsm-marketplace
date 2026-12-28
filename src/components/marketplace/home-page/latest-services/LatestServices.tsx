import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/marketplace";
import type { Market } from "@/lib/markets";
import { ServiceCard } from "@/components/marketplace/other-features/service-card";
import { ScanReveal } from "@/components/marketplace/other-features/scan-reveal";

/** Newest services by real creation date. */
export function LatestServices({ services, market }: { services: Service[]; market: Market }) {
  return (
    <ScanReveal className="container section" delay={40}>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">STAY ONE STEP AHEAD</p>
          <h2>Latest services</h2>
        </div>
        <Link className="text-link" to="/services">
          View all
          <ArrowRight />
        </Link>
      </div>
      <div className="product-grid">
        {services.map((service, index) => (
          <ServiceCard market={market} key={service.id} service={service} index={index} />
        ))}
      </div>
    </ScanReveal>
  );
}
