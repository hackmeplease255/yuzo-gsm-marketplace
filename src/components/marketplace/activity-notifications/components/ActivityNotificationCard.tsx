import { BadgeCheck, Sparkles, X } from "lucide-react";
import { ProductArt } from "@/components/marketplace/other-features/product-art";
import type { MarketplaceActivityItem } from "../activity-notification.types";
import { formatActivityAge } from "../services/activity-notification.data";
import { NotificationIcon } from "./NotificationIcon";
import styles from "../styles/ActivityNotification.module.css";

const cx = (...names: Array<string | false | null | undefined>) =>
  names
    .filter((name): name is string => Boolean(name))
    .map((name) => styles[name] ?? "")
    .join(" ");

/**
 * Presentation only: a compact white activity card with media/flag, message,
 * status line and close button. It does not fetch, invent or mutate anything.
 */
export function ActivityNotificationCard({
  item,
  onDismiss,
}: {
  item: MarketplaceActivityItem;
  onDismiss: () => void;
}) {
  const isActivity = item.source === "activity";
  const age = isActivity ? formatActivityAge(item.occurredAt) : "";
  const detail = isActivity ? age : (item.detail ?? "Marketplace update");
  const hasService = Boolean(item.service);
  const flagCode = item.country?.code;

  return (
    <article className={cx("card")} data-notification-kind={item.kind}>
      <div className={cx("media")}>
        {hasService && item.service ? (
          <ProductArt
            brand={item.service.brand || "TECHFIX"}
            small
            artworkUrl={item.service.artworkUrl}
            brandLogoUrl={item.service.brandLogoUrl}
          />
        ) : flagCode ? (
          <img
            className={cx("flagTile")}
            src={`/flags/${flagCode}.svg`}
            alt=""
            width={52}
            height={52}
            draggable={false}
          />
        ) : (
          <span className={cx("iconTile", isActivity ? "iconTileActivity" : "iconTilePromo")}>
            <NotificationIcon kind={item.kind} size={24} />
          </span>
        )}

        {hasService && flagCode && (
          <span className={cx("flagBadge")} aria-hidden="true">
            <img src={`/flags/${flagCode}.svg`} alt="" width={22} height={22} draggable={false} />
          </span>
        )}
      </div>

      <div className={cx("body")}>
        <div className={cx("kicker", isActivity ? "kickerActivity" : "kickerPromo")}>
          <span className={cx("dot", isActivity ? "dotActivity" : "dotPromo")} aria-hidden="true" />
          <NotificationIcon kind={item.kind} size={11} />
          <span>{isActivity ? "Recent activity" : "Marketplace highlight"}</span>
        </div>

        <p className={cx("message")}>{item.message}</p>

        <div className={cx("meta")}>
          <span className={cx("metaStatus", isActivity ? "metaStatusActivity" : "metaStatusPromo")}>
            {isActivity ? (
              <BadgeCheck size={12} aria-hidden="true" />
            ) : (
              <Sparkles size={12} aria-hidden="true" />
            )}
            {item.metaLabel}
          </span>
          {detail && (
            <>
              <span className={cx("separator")} aria-hidden="true">
                &middot;
              </span>
              <span className={cx("metaDetail")}>{detail}</span>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        className={cx("close")}
        aria-label="Dismiss notification"
        onClick={onDismiss}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </article>
  );
}
