/** Shared types for real marketplace activity and promotional highlights. */

export type ActivityKind = "deposit" | "activation" | "rental" | "order";
export type NotificationKind = ActivityKind | "promotion";
export type NotificationSource = "activity" | "promotion";

export type ActivityCountry = {
  code: string;
  name: string;
};

export type ActivityServiceRef = {
  name: string;
  brand: string;
  slug: string;
  artworkUrl?: string | undefined;
  brandLogoUrl?: string | undefined;
};

/**
 * One card in the notification rotation.
 *
 * Activity items come only from completed backend records. Promotion items come
 * only from the live catalogue and never describe a customer transaction.
 */
export type MarketplaceActivityItem = {
  id: string;
  source: NotificationSource;
  kind: NotificationKind;
  message: string;
  metaLabel: string;
  detail?: string | undefined;
  occurredAt?: string | undefined;
  country?: ActivityCountry | null;
  service?: ActivityServiceRef | null;
};
