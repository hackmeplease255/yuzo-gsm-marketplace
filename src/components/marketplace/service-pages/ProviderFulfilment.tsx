import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Clock3, Headphones, ShieldCheck, Wrench } from "lucide-react";
import { whatsapp, type Service } from "@/lib/marketplace";
import type { ToolProfile } from "./types";
import { cx } from "./classNames";

export function ProviderFulfilment({
  service,
  profile,
}: {
  service: Pick<Service, "brand" | "delivery_time">;
  profile: ToolProfile;
}) {
  const official = profile.resources.find((resource) => resource.kind === "link") ?? profile.resources[0];

  return (
    <section className={cx("card", "providerCard")}>
      <div className={cx("providerHead")}>
        <div className={cx("providerNames")}>
          <p className={cx("providerEyebrow")}>Provider</p>
          <h3 className={cx("toolName")}>{profile.name}</h3>
        </div>
        <span className={cx("providerSeal")}>
          <BadgeCheck size={16} aria-hidden="true" />
          Verified
        </span>
      </div>
      <p className={cx("toolSummary")}>{profile.summary}</p>
      <Link
        to="/services"
        search={{ q: profile.searchTerm ?? service.brand }}
        className={cx("offerLink")}
      >
        {profile.offerLabel ?? `View all ${service.brand} offers`}
        <ArrowRight size={14} aria-hidden="true" />
      </Link>

      <ul className={cx("fulfilList")}>
        <li>
          <Wrench size={15} aria-hidden="true" />
          <span>
            <strong>Fulfilment</strong> Reviewed and delivered by the TECHFIX UNLOCKER HUB team.
          </span>
        </li>
        <li>
          <Clock3 size={15} aria-hidden="true" />
          <span>
            <strong>Delivery</strong> {service.delivery_time}
          </span>
        </li>
        <li>
          <ShieldCheck size={15} aria-hidden="true" />
          <span>
            <strong>Protection</strong> Rejected orders are refunded to your wallet.
          </span>
        </li>
        <li>
          <Headphones size={15} aria-hidden="true" />
          <span>
            <strong>Support</strong>{" "}
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className={cx("inlineLink")}
            >
              Chat on WhatsApp
            </a>
          </span>
        </li>
      </ul>

      {official && (
        <a
          href={official.href}
          target="_blank"
          rel="noopener noreferrer"
          className={cx("providerSite")}
        >
          {official.label}
          <ArrowRight size={13} aria-hidden="true" />
        </a>
      )}
    </section>
  );
}
