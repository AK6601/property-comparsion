"use client";

import { api } from "@/lib/api";
import { eur } from "@/lib/format";
import { useApi } from "@/hooks/use-api";
import { StatCard } from "./stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function DashboardOverview() {
  const { data: global, loading: gLoading, error: gError } = useApi(api.getGlobalStats);
  const { data: areas, loading: aLoading, error: aError } = useApi(api.getAreaStats);

  if (gLoading || aLoading) {
    return <div className="text-muted-foreground p-8">Loading dashboard...</div>;
  }

  if (gError || aError) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 rounded-md">
        Failed to load dashboard: {gError || aError}. Is the backend running?
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Properties"
          value={global?.total_properties?.toString() ?? "0"}
        />
        <StatCard
          title="Areas Tracked"
          value={global?.total_areas?.toString() ?? "0"}
        />
        <StatCard
          title="Global Avg. Price"
          value={eur(global?.global_avg_price)}
        />
        <StatCard
          title="Global Avg. Price/m²"
          value={eur(global?.global_avg_price_per_sqm)}
        />
      </div>

      {/* Area breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Areas Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {areas?.map((a) => (
              <Card key={a.folder} className="border">
                <CardContent className="pt-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-lg">{a.folder}</h3>
                    <Badge variant="secondary">{a.count} listings</Badge>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Avg. Price</span>
                      <span className="font-medium">{eur(a.avg_price)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Avg. Price/m²</span>
                      <span className="font-medium">{eur(a.avg_price_per_sqm)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Avg. Size</span>
                      <span className="font-medium">{a.avg_size} m²</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Price Range</span>
                      <span className="font-medium">
                        {eur(a.min_price)} – {eur(a.max_price)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Chart */}
          {areas && areas.length > 0 && (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={areas}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="folder" />
                <YAxis
                  tickFormatter={(v) =>
                    `€${(v / 1000).toFixed(0)}k`
                  }
                />
                <Tooltip
                  formatter={(value) => [eur(Number(value)), ""]}
                />
                <Bar
                  dataKey="avg_price_per_sqm"
                  fill="hsl(var(--primary))"
                  name="Avg. Price/m²"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
