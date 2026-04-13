"use client";

import { useState } from "react";
import { api, Property, CompareResult } from "@/lib/api";
import { eur, num } from "@/lib/format";
import { useApi } from "@/hooks/use-api";
import { PropertyPicker } from "./property-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

function PropertyColumn({ p }: { p: Property }) {
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold">{p.title}</h3>
      <p className="text-sm text-muted-foreground">{p.location}</p>
      <div className="space-y-2 text-sm">
        <Row label="Price" value={eur(p.price_eur)} />
        {p.size_sqm > 0 && <Row label="Size" value={`${num(p.size_sqm)} m²`} />}
        {p.size_sqm > 0 && (
          <Row
            label="Price/m²"
            value={eur(p.price_eur / p.size_sqm)}
          />
        )}
        <Row label="Rooms" value={p.rooms?.toString() ?? "—"} />
        <Row label="Age" value={p.age_years != null ? `${p.age_years} years` : "—"} />
        <Row label="Hausgeld" value={p.hausgeld_eur != null ? `${eur(p.hausgeld_eur)}/mo` : "—"} />
        {p.address && <Row label="Address" value={p.address} />}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function MarkdownBlock({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <br key={i} />;
        if (trimmed.startsWith("### "))
          return <h4 key={i} className="font-semibold text-base mt-3">{trimmed.slice(4)}</h4>;
        if (trimmed.startsWith("## "))
          return <h3 key={i} className="font-semibold text-lg mt-4">{trimmed.slice(3)}</h3>;
        if (trimmed.startsWith("# "))
          return <h2 key={i} className="font-bold text-xl mt-4">{trimmed.slice(2)}</h2>;
        if (trimmed.startsWith("- ") || trimmed.startsWith("* "))
          return (
            <div key={i} className="flex gap-2 ml-4">
              <span className="text-muted-foreground">-</span>
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

function renderInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

export function ComparisonView() {
  const { data: properties } = useApi(api.getProperties);
  const [idA, setIdA] = useState<number | null>(null);
  const [idB, setIdB] = useState<number | null>(null);
  const [comparison, setComparison] = useState<CompareResult | null>(null);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCompare = async () => {
    if (!idA || !idB) return;
    setLoading(true);
    setAiInsights(null);
    setError(null);
    try {
      const result = await api.compare(idA, idB);
      setComparison(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAI = async () => {
    if (!idA || !idB) return;
    setAiLoading(true);
    try {
      const result = await api.compareAI(idA, idB);
      setAiInsights(result.insights);
    } catch {
      setAiInsights("AI analysis unavailable. Ensure an AI provider is configured.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pickers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <div>
          <label className="text-sm font-medium mb-1.5 block">Property A</label>
          <PropertyPicker
            properties={properties ?? []}
            value={idA}
            onChange={setIdA}
            label="Select Property A"
          />
        </div>
        <div className="flex justify-center">
          <Button
            onClick={handleCompare}
            disabled={!idA || !idB || loading}
            size="lg"
          >
            {loading ? "Comparing..." : "Compare"}
          </Button>
        </div>
        <div>
          <label className="text-sm font-medium mb-1.5 block">Property B</label>
          <PropertyPicker
            properties={properties ?? []}
            value={idB}
            onChange={setIdB}
            label="Select Property B"
          />
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 rounded-md text-sm">
          {error}
        </div>
      )}

      {/* 3-Column Comparison */}
      {comparison && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-3 gap-6">
              {/* Property A */}
              <PropertyColumn p={comparison.property_a} />

              {/* Delta Column */}
              <div className="flex flex-col items-center justify-start pt-10 space-y-3">
                <h3 className="text-lg font-bold text-muted-foreground mb-2">
                  Delta (B - A)
                </h3>
                {Object.entries(comparison.deltas).map(([key, val]) => (
                  <div
                    key={key}
                    className="text-center px-3 py-1.5 bg-muted rounded-md text-sm font-mono"
                  >
                    <div className="text-xs text-muted-foreground capitalize">
                      {key.replace(/_/g, " ")}
                    </div>
                    <div
                      className={
                        val.startsWith("+")
                          ? "text-red-600 dark:text-red-400"
                          : val.startsWith("-")
                            ? "text-green-600 dark:text-green-400"
                            : ""
                      }
                    >
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Property B */}
              <PropertyColumn p={comparison.property_b} />
            </div>

            <Separator className="my-6" />

            {/* AI Insights */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">AI Insights</h3>
                <Button
                  variant="outline"
                  onClick={handleAI}
                  disabled={aiLoading}
                >
                  {aiLoading ? "Analyzing..." : "Get AI Analysis"}
                </Button>
              </div>
              {aiInsights && (
                <Card className="bg-muted/50">
                  <CardContent className="pt-4">
                    <MarkdownBlock text={aiInsights} />
                  </CardContent>
                </Card>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
