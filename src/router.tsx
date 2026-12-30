import { QueryClient, dehydrate, hydrate, type DehydratedState } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

type RouterDehydratedState = { queryClientState: DehydratedState };

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Send the server's route loader query results to the client so the first
    // hydration uses them instead of suspending and re-fetching the homepage.
    // Cast: Query's snapshot is JSON data at runtime; only its method types
    // contain `unknown`, which the router's serializable check rejects.
    dehydrate: () =>
      ({
        queryClientState: dehydrate(queryClient, { shouldDehydrateMutation: () => false }),
      }) as unknown as Record<string, never>,
    hydrate: (dehydrated) => {
      const state = dehydrated as unknown as RouterDehydratedState;
      hydrate(queryClient, state.queryClientState);
    },
  });

  return router;
};
