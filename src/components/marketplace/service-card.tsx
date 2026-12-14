import { Link } from "@tanstack/react-router";
import { Clock3, ArrowUpRight, Zap } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { money, categories, type Service } from "@/lib/marketplace";
import { ProductArt } from "./product-art";

export function ServiceCard({
  service,
  ranking = false,
  currency = "TZS",
  index = 0,
}: {
  service: Service;
  ranking?: boolean;
  currency?: string;
  index?: number;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.article
      className="service-card"
      initial={reduced ? false : { opacity: 0, y: 22, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.5,
        delay: reduced ? 0 : Math.min(index * 0.045, 0.28),
        ease: [0.16, 1, 0.3, 1],
      }}
      {...(reduced ? {} : { whileHover: { y: -7 }, whileTap: { scale: 0.985 } })}
    >
      <Link
        to="/services/$slug"
        params={{ slug: service.slug }}
        className="art-link"
        aria-label={service.name}
      >
        <ProductArt brand={service.brand} />
        {ranking && service.rank && (
          <span className={`rank ${service.rank === 1 ? "first" : ""}`}>#{service.rank}</span>
        )}
        {service.is_new && <span className="new-badge">NEW</span>}
      </Link>
      <div className="service-body">
        <p className="service-category">
          {categories.find((category) => category.id === service.category)?.name}
        </p>
        <Link to="/services/$slug" params={{ slug: service.slug }}>
          <h3>{service.name}</h3>
        </Link>
        <div className="service-meta">
          <span>
            {service.delivery_time === "Instant" ? <Zap size={12} /> : <Clock3 size={12} />}{" "}
            {service.delivery_time}
          </span>
          <span className="availability">{service.available ? "Available" : "Unavailable"}</span>
        </div>
        <div className="price-row">
          <strong>{money(service.price, currency)}</strong>
          <Button asChild size="icon" variant="secondary">
            <Link
              to="/services/$slug"
              params={{ slug: service.slug }}
              aria-label={`Order ${service.name}`}
            >
              <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
