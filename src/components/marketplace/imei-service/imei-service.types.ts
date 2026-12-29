import type { Service } from "@/lib/marketplace";
import type { Market } from "@/lib/markets";

/** Category id used when no category filter is active. */
export const ALL_CATEGORIES = "all";

/** The existing catalogue category that belongs to the IMEI / SN page. */
export const IMEI_CATALOGUE_CATEGORY = "imei";

/** One entry in the category dropdown, built from real catalogue metadata. */
export type ImeiCategoryOption = {
  id: string;
  label: string;
  count: number;
};

/** Active search and category filter for the IMEI / SN page. */
export type ImeiServiceFilters = {
  query: string;
  categoryId: string;
};

/** Values the page passes to the search input. */
export type ImeiServiceSearchProps = {
  value: string;
  onChange: (value: string) => void;
};

/** Values the page passes to the category dropdown. */
export type ImeiCategoryFilterProps = {
  categories: ImeiCategoryOption[];
  totalCount: number;
  value: string;
  onChange: (categoryId: string) => void;
};

/** Props for one service card. */
export type ImeiServiceCardProps = {
  service: Service;
  market: Market;
};

/** Props for the responsive card grid. */
export type ImeiServiceGridProps = {
  services: Service[];
  market: Market;
};

/** State and actions returned by the IMEI / SN data hook. */
export type UseImeiServicesResult = {
  /** Visible slice of the filtered services. */
  services: Service[];
  /** Every service that matches the current filters. */
  filtered: Service[];
  /** Brand categories derived from the IMEI catalogue. */
  categories: ImeiCategoryOption[];
  /** Total IMEI services in the catalogue. */
  totalServices: number;
  /** Number of services that match the current filters. */
  totalCount: number;
  query: string;
  categoryId: string;
  pageSize: number;
  hasMore: boolean;
  remaining: number;
  isLoadingMore: boolean;
  setQuery: (value: string) => void;
  setCategoryId: (value: string) => void;
  clearFilters: () => void;
  showMore: () => void;
};
