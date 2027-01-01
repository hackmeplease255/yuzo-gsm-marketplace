import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getWalletFundingOptions } from "@/lib/fimipay.functions";

export const walletFundingQueryKey = ["wallet-funding-options"] as const;

/**
 * Reads payment availability from the server. The Add Balance form only shows
 * the methods returned here, so unconfigured or paused providers are never
 * advertised as available.
 */
export function useWalletFunding({ enabled = true }: { enabled?: boolean } = {}) {
  const fetchOptions = useServerFn(getWalletFundingOptions);
  return useQuery({
    queryKey: walletFundingQueryKey,
    queryFn: () => fetchOptions(),
    enabled,
    staleTime: 60_000,
    retry: 1,
  });
}
