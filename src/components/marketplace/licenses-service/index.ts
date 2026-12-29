export { LicensesServicePage } from "./components/LicensesServicePage";
export { LicensesServiceSearch } from "./components/LicensesServiceSearch";
export { LicensesCategoryFilter } from "./components/LicensesCategoryFilter";
export { LicensesServiceGrid } from "./components/LicensesServiceGrid";
export { LicensesServiceCard } from "./components/LicensesServiceCard";
export { LicensesServiceSkeleton, LicensesServicePending } from "./components/LicensesServiceSkeleton";
export { LicensesServiceEmptyState } from "./components/LicensesServiceEmptyState";
export { useLicensesServices } from "./hooks/use-licenses-services";
export {
  LICENSES_PAGE_SIZE,
  normalizeText,
  isLicensesService,
  searchTextFor,
  matchesQuery,
  buildLicensesCategories,
  filterLicensesServices,
  pageServices,
  nextVisibleCount,
  deliveryBars,
  splitPriceLabel,
} from "./licenses-service.logic";
export {
  ALL_CATEGORIES,
  LICENSES_CATALOGUE_CATEGORY,
  type LicensesCategoryOption,
  type LicensesServiceFilters,
  type LicensesServiceSearchProps,
  type LicensesCategoryFilterProps,
  type LicensesServiceCardProps,
  type LicensesServiceGridProps,
  type UseLicensesServicesResult,
} from "./licenses-service.types";
