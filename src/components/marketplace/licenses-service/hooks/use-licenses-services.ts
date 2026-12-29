import { useCallback, useMemo, useState, useTransition } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { servicesQuery } from "@/lib/queries";
import { ALL_CATEGORIES, type UseLicensesServicesResult } from "../licenses-service.types";
import {
  LICENSES_PAGE_SIZE,
  buildLicensesCategories,
  filterLicensesServices,
  isLicensesService,
  nextVisibleCount,
  pageServices,
} from "../licenses-service.logic";

/**
 * Reads the real Supabase-backed catalogue through the shared React Query
 * options and keeps search, category and page state for the IMEI / SN page.
 * The route loader prefetches the same query, so the page renders data on the
 * server and reuses it in the browser without a loading flash.
 */
export function useLicensesServices(): UseLicensesServicesResult {
  const { data } = useSuspenseQuery(servicesQuery);
  const [queryText, setQueryText] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [visibleCount, setVisibleCount] = useState(LICENSES_PAGE_SIZE);
  const [isLoadingMore, startTransition] = useTransition();

  const catalogue = useMemo(() => data.filter(isLicensesService), [data]);
  const categories = useMemo(() => buildLicensesCategories(catalogue), [catalogue]);
  const filtered = useMemo(
    () => filterLicensesServices(catalogue, { query: queryText, categoryId }),
    [catalogue, queryText, categoryId],
  );
  const services = useMemo(
    () => pageServices(filtered, visibleCount, LICENSES_PAGE_SIZE),
    [filtered, visibleCount],
  );

  const setQuery = useCallback((value: string) => {
    setQueryText(value);
    setVisibleCount(LICENSES_PAGE_SIZE);
  }, []);

  const setCategory = useCallback((value: string) => {
    setCategoryId(value);
    setVisibleCount(LICENSES_PAGE_SIZE);
  }, []);

  const clearFilters = useCallback(() => {
    setQueryText("");
    setCategoryId(ALL_CATEGORIES);
    setVisibleCount(LICENSES_PAGE_SIZE);
  }, []);

  const showMore = useCallback(() => {
    startTransition(() => {
      setVisibleCount((current) => nextVisibleCount(current, filtered.length, LICENSES_PAGE_SIZE));
    });
  }, [filtered.length]);

  const remaining = Math.max(0, filtered.length - services.length);

  return {
    services,
    filtered,
    categories,
    totalServices: catalogue.length,
    totalCount: filtered.length,
    query: queryText,
    categoryId,
    pageSize: LICENSES_PAGE_SIZE,
    hasMore: remaining > 0,
    remaining,
    isLoadingMore,
    setQuery,
    setCategoryId: setCategory,
    clearFilters,
    showMore,
  };
}
