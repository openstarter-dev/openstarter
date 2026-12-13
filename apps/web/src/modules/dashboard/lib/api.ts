import type { InferResponseType } from "@/api/client";
import { queryOptions } from "@tanstack/react-query";

import { client, unwrapQuery, withAbort } from "@/lib/api";

const getStats = client.api.user["dashboard-stats"].$get;

type DashboardStats = NonNullable<InferResponseType<typeof getStats, 200>["data"]>;

export const dashboardKeys = {
  stats: () => ["dashboard", "stats"] as const,
};

const queries = {
  stats: () =>
    queryOptions({
      queryFn: async ({ signal }) => {
        const res = await getStats(undefined, withAbort(signal));
        return unwrapQuery<DashboardStats>(res, "Failed to load dashboard stats");
      },
      queryKey: dashboardKeys.stats(),
      refetchOnWindowFocus: true,
      staleTime: 30_000,
    }),
};

export const dashboard = { queries } as const;
