import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Info } from "lucide-react";
import type { Service } from "@/lib/marketplace";
import type { ServiceResource } from "./types";
import { cx } from "./classNames";

function resourceIcon(kind?: ServiceResource["kind"]) {
  if (kind === "download") return "↓";
  if (kind === "account") return "↗";
  return "↗";
}

export function ServiceResources({
  service,
  resources,
}: {
  service: Pick<Service, "category">;
  resources: ServiceResource[];
}) {
  return (
    <div className={cx("resources")}>
      <div className={cx("resourcesHead")}>
        <h3 className={cx("resourcesTitle")}>Resources</h3>
        {service.category === "licenses" ? (
          <p className={cx("resourcesNote")}>
            <Info size={14} aria-hidden="true" />
            Register an account before submit
          </p>
        ) : (
          <p className={cx("resourcesSub")}>Official links and help for this service.</p>
        )}
      </div>

      {resources.length > 0 && (
        <div className={cx("resourcesList")}>
          {resources.map((resource) => (
            <a
              key={resource.href}
              href={resource.href}
              target="_blank"
              rel="noopener noreferrer"
              className={cx("resourceBtn")}
            >
              <span className={cx("resourceIcon")} aria-hidden="true">
                {resourceIcon(resource.kind)}
              </span>
              {resource.label}
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}

      <div className={cx("helpBlock")}>
        <p className={cx("helpTitle")}>
          <BookOpen size={14} aria-hidden="true" />
          Help &amp; policies
        </p>
        <div className={cx("helpList")}>
          <Link to="/legal/$policy" params={{ policy: "delivery" }} className={cx("helpLink")}>
            Delivery policy
          </Link>
          <Link to="/legal/$policy" params={{ policy: "refund" }} className={cx("helpLink")}>
            Refund policy
          </Link>
          <Link to="/legal/$policy" params={{ policy: "terms" }} className={cx("helpLink")}>
            Terms of service
          </Link>
          <Link to="/support" className={cx("helpLink")}>
            Contact support
          </Link>
          <Link to="/orders" className={cx("helpLink")}>
            Track my orders
          </Link>
        </div>
      </div>
    </div>
  );
}
