import { ArrowDownToLine, ShoppingBag, Sparkles, Timer, Zap } from "lucide-react";
import type { NotificationKind } from "../activity-notification.types";

/** Small semantic icon for each activity or promotion kind. */
export function NotificationIcon({
  kind,
  size = 14,
  className,
}: {
  kind: NotificationKind;
  size?: number;
  className?: string | undefined;
}) {
  if (kind === "deposit") {
    return <ArrowDownToLine size={size} className={className} aria-hidden="true" />;
  }
  if (kind === "activation") {
    return <Zap size={size} className={className} aria-hidden="true" />;
  }
  if (kind === "rental") {
    return <Timer size={size} className={className} aria-hidden="true" />;
  }
  if (kind === "order") {
    return <ShoppingBag size={size} className={className} aria-hidden="true" />;
  }
  return <Sparkles size={size} className={className} aria-hidden="true" />;
}
