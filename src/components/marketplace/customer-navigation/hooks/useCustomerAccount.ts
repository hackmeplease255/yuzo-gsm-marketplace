import { useQuery } from "@tanstack/react-query";
import { accountQuery } from "@/lib/queries";
import { useSession } from "@/components/marketplace/login/session";
import type { CustomerHeaderAccount } from "../types";

/** Real customer identity and wallet balance for the authenticated header. */
export function useCustomerAccount() {
  const session = useSession();
  const query = useQuery({ ...accountQuery, enabled: !!session.user });
  const profile = query.data?.profile;
  const displayName = profile?.display_name || profile?.username || "Customer";
  const account: CustomerHeaderAccount = {
    displayName,
    initial: displayName.trim().charAt(0).toUpperCase() || "?",
    avatarUrl: profile?.avatar_url ?? null,
    balance: Number(query.data?.wallet?.available ?? 0),
    isAdmin: query.data?.isAdmin === true,
  };
  return { ...session, account, accountLoading: query.isLoading };
}
