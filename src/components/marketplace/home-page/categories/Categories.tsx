import { Link } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { categories, type Service } from "@/lib/marketplace";
import { BrandLogo } from "@/components/marketplace/other-features/product-art";
import { RevealSection } from "../RevealSection";
import styles from "./Categories.module.css";

/** Category band with a stacked brand fan built from available services. */
export function Categories({ services }: { services: Service[] }) {
  const reduced = useReducedMotion();

  return (
    <RevealSection className={`category-band ${styles["band"]} section`}>
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-eyebrow">A SOLUTION FOR EVERY JOB</p>
            <h2>Choose your service type</h2>
          </div>
          <Link className="text-link" to="/services">
            All categories
            <ArrowRight />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((category) => (
            <motion.div key={category.id} {...(reduced ? {} : { whileHover: { y: -4 } })}>
              <Link
                {...(category.id === "imei"
                  ? { to: "/imei" as const }
                  : category.id === "licenses"
                    ? { to: "/licenses" as const }
                    : category.id === "rental"
                      ? { to: "/rental" as const }
                      : { to: "/services" as const, search: { category: (category as any).id } })}
                className="category-item"
              >
                <div className="category-media" aria-hidden="true">
                  <div className="category-fan">
                    {services
                      .filter((service) => service.category === category.id)
                      .slice(0, 3)
                      .map((service) => (
                        <span className="category-thumb" key={service.id}>
                          <BrandLogo brand={service.brand} overrideUrl={service.brand_logo_url || service.artwork_url || undefined} />
                        </span>
                      ))}
                  </div>
                </div>
                <div className="category-body">
                  <span className="category-name">{category.name}</span>
                  <span className="category-desc">{category.description}</span>
                  <span className="category-go">
                    Explore <ArrowRight size={13} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </RevealSection>
  );
}
