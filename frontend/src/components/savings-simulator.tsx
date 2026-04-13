"use client";

import { useState } from "react";
import { api, SavingsResult } from "@/lib/api";
import { eur } from "@/lib/format";
import { useApi } from "@/hooks/use-api";
import { PropertyPicker } from "./property-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatCard } from "./stat-card";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function SavingsSimulator() {
  const { data: properties } = useApi(api.getProperties);
  const [propertyId, setPropertyId] = useState<number | null>(null);
  const [years, setYears] = useState(10);
  const [appreciation, setAppreciation] = useState(2.0);
  const [currentSavings, setCurrentSavings] = useState(50000);
  const [monthlyReturn, setMonthlyReturn] = useState(0.5);
  const [result, setResult] = useState<SavingsResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCalculate = async () => {
    if (!propertyId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.calculateSavings({
        target_property_id: propertyId,
        time_horizon_years: Math.max(1, years),
        annual_appreciation_pct: appreciation,
        current_savings: Math.max(0, currentSavings),
        monthly_return_pct: Math.max(0, monthlyReturn),
      });
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Calculation failed");
    } finally {
      setLoading(false);
    }
  };

  // Generate chart data showing savings growth over time
  const chartData = result
    ? Array.from({ length: result.months + 1 }, (_, month) => {
        const i = monthlyReturn / 100;
        const fvSavings = currentSavings * Math.pow(1 + i, month);
        const fvContributions =
          i > 0
            ? result.required_monthly_savings *
              ((Math.pow(1 + i, month) - 1) / i)
            : result.required_monthly_savings * month;
        const total = fvSavings + fvContributions;
        const target =
          result.target_price *
          Math.pow(1 + appreciation / 100, month / 12);
        return {
          month,
          year: (month / 12).toFixed(1),
          savings: Math.round(total),
          target: Math.round(target),
        };
      }).filter((_, i, arr) => i % 6 === 0 || i === arr.length - 1)
    : [];

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <Card>
        <CardHeader>
          <CardTitle>Path to Purchase Calculator</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="md:col-span-2 lg:col-span-3">
              <Label>Target Property</Label>
              <PropertyPicker
                properties={properties ?? []}
                value={propertyId}
                onChange={setPropertyId}
                label="Select target property"
              />
            </div>
            <div>
              <Label htmlFor="years">Time Horizon (years)</Label>
              <Input
                id="years"
                type="number"
                min={1}
                max={40}
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="appreciation">Annual Price Appreciation (%)</Label>
              <Input
                id="appreciation"
                type="number"
                step={0.1}
                value={appreciation}
                onChange={(e) => setAppreciation(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="savings">Current Savings (EUR)</Label>
              <Input
                id="savings"
                type="number"
                min={0}
                value={currentSavings}
                onChange={(e) => setCurrentSavings(Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="return">Monthly Investment Return (%)</Label>
              <Input
                id="return"
                type="number"
                step={0.01}
                value={monthlyReturn}
                onChange={(e) => setMonthlyReturn(Number(e.target.value))}
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleCalculate}
                disabled={!propertyId || loading}
                className="w-full"
              >
                {loading ? "Calculating..." : "Calculate Savings Plan"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard
              title="Required Monthly Savings"
              value={eur(result.required_monthly_savings)}
              subtitle="to reach target"
              className="border-2 border-primary"
            />
            <StatCard
              title="Future Target Price"
              value={eur(result.future_price)}
              subtitle={`after ${years} years appreciation`}
            />
            <StatCard
              title="Gap to Fill"
              value={eur(result.gap)}
              subtitle="after current savings grow"
            />
            <StatCard
              title="Interest Earned"
              value={eur(result.total_interest_earned)}
              subtitle="from investments"
            />
          </div>

          {/* Savings Growth Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Savings Growth vs. Target Price</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="year"
                    label={{ value: "Years", position: "bottom" }}
                  />
                  <YAxis
                    tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value, name) => [
                      eur(Number(value)),
                      name === "savings" ? "Your Savings" : "Target Price",
                    ]}
                    labelFormatter={(l) => `Year ${l}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="target"
                    stroke="hsl(0, 70%, 50%)"
                    fill="hsl(0, 70%, 50%)"
                    fillOpacity={0.1}
                    name="target"
                    strokeDasharray="5 5"
                  />
                  <Area
                    type="monotone"
                    dataKey="savings"
                    stroke="hsl(142, 70%, 45%)"
                    fill="hsl(142, 70%, 45%)"
                    fillOpacity={0.2}
                    name="savings"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
