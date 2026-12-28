import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { Service } from "@/lib/marketplace";
import type { Market } from "@/lib/markets";
import { ServiceCard } from "@/components/marketplace/other-features/service-card";
import { ScanReveal } from "@/components/marketplace/other-features/scan-reveal";

/** Most ordered services ranked by real order volume, then admin rank. */
export function MostOrdered({ services, market }: { services: Service[]; market: Market }) {
  return (
    <ScanReveal className="container section pt-0" delay={80}>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">TRUSTED BY GSM PROFESSIONALS</p>
          <h2>Most ordered services</h2>
        </div>
        <Link className="text-link" to="/services" search={{ sort: "popular" }}>
          Browse all
          <ArrowRight />
        </Link>
      </div>
      <div className="product-grid">
        {services.map((service, index) => (
          <ServiceCard
            market={market}
            key={service.id}
            service={service}
            ranking
            rank={index + 1}
            index={index}
          />
        ))}
      </div>
    </ScanReveal>
  );
}
