import { m } from "@/i18n/messages";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LineChart } from "@/components/ui/line-chart";
import { Skeleton } from "@/components/ui/skeleton";

import type { DashboardStats } from "./stats-view";

function formatTick(date: string): string {
  return date.slice(5);
}

export function CreditActivityChart({
  isPending,
  stats,
}: {
  isPending: boolean;
  stats: DashboardStats | undefined;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m["dashboard.chart.title"]()}</CardTitle>
        <CardDescription>{m["dashboard.chart.description"]()}</CardDescription>
      </CardHeader>
      <CardContent>
        {isPending || !stats ? (
          <Skeleton className="h-[240px] w-full" />
        ) : (
          <LineChart
            ariaLabel={m["dashboard.chart.aria"]()}
            data={stats.trend}
            dateLabel={m["dashboard.chart.date"]()}
            formatTickLabel={formatTick}
            series={[
              { dataKey: "granted", label: m["dashboard.chart.granted"]() },
              { dataKey: "consumed", label: m["dashboard.chart.consumed"]() },
            ]}
          />
        )}
      </CardContent>
    </Card>
  );
}
