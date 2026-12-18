import { queryOptions } from "@tanstack/react-query";
import { getServices, getAccount, getOrderStats } from "./marketplace.functions";
export const servicesQuery = queryOptions({
  queryKey: ["services"],
  queryFn: () => getServices(),
  staleTime: 60000,
});
export const orderStatsQuery = queryOptions({
  queryKey: ["order-stats"],
  queryFn: () => getOrderStats(),
  staleTime: 60000,
});
export const accountQuery = queryOptions({
  queryKey: ["account"],
  queryFn: () => getAccount(),
  staleTime: 15000,
});
