import { useCallback, useMemo, useState, useTransition } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { servicesQuery } from "@/lib/queries";
import { ALL_CATEGORIES, type UseImeiServicesResult } from "../imei-service.types";
import {
  IMEI_PAGE_SIZE,
  buildImeiCategories,
  filterImeiServices,
  isImeiService,
  nextVisibleCount,
  pageServices,
} from "../imei-service.logic";

/**
 * Reads the real Supabase-backed catalogue through the shared React Query
 * options and keeps search, category and page state for the IMEI / SN page.
 * The route loader prefetches the same query, so the page renders data on the
 * server and reuses it in the browser without a loading flash.
 */
export function useImeiServices(): UseImeiServicesResult {
  const { data } = useSuspenseQuery(servicesQuery);
  const [queryText, setQueryText] = useState("");
  const [categoryId, setCategoryId] = useState(ALL_CATEGORIES);
  const [visibleCount, setVisibleCount] = useState(IMEI_PAGE_SIZE);
  const [isLoadingMore, startTransition] = useTransition();

  const catalogue = useMemo(() => data.filter(isImeiService), [data]);
  const categories = useMemo(() => buildImeiCategories(catalogue), [catalogue]);
  const filtered = useMemo(
    () => filterImeiServices(catalogue, { query: queryText, categoryId }),
    [catalogue, queryText, categoryId],
  );
  const services = useMemo(
    () => pageServices(filtered, visibleCount, IMEI_PAGE_SIZE),
    [filtered, visibleCount],
  );

  const setQuery = useCallback((value: string) => {
    setQueryText(value);
    setVisibleCount(IMEI_PAGE_SIZE);
  }, []);

  const setCategory = useCallback((value: string) => {
    setCategoryId(value);
    setVisibleCount(IMEI_PAGE_SIZE);
  }, []);

  const clearFilters = useCallback(() => {
    setQueryText("");
    setCategoryId(ALL_CATEGORIES);
    setVisibleCount(IMEI_PAGE_SIZE);
  }, []);

  const showMore = useCallback(() => {
    startTransition(() => {
      setVisibleCount((current) => nextVisibleCount(current, filtered.length, IMEI_PAGE_SIZE));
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
    pageSize: IMEI_PAGE_SIZE,
    hasMore: remaining > 0,
    remaining,
    isLoadingMore,
    setQuery,
    setCategoryId: setCategory,
    clearFilters,
    showMore,
  };
}
