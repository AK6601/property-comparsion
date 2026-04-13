"use client";

import { useState, useEffect } from "react";
import { api, PricingProperty } from "@/lib/api";
import { eur, pct } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Trash2 } from "lucide-react";

const statusColors: Record<string, string> = {
  underpriced: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  overpriced: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  fair: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  unknown: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
};

export function PricingTable() {
  const [pricing, setPricing] = useState<PricingProperty[] | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data = await api.getPricing();
      setPricing(data);
    } catch (e) {
      console.error("Failed to fetch pricing data", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this property? This will remove the Markdown file from your vault.")) {
      return;
    }
    
    try {
      await api.deleteProperty(id);
      // Optimistic update
      setPricing(prev => prev ? prev.filter(p => p.id !== id) : null);
    } catch (e) {
      alert("Failed to delete property");
      console.error(e);
    }
  };

  if (loading) {
    return <div className="text-muted-foreground p-8">Loading pricing data...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pricing Analysis — Over/Underpriced Detection</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Property</TableHead>
              <TableHead>Area</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Price/m²</TableHead>
              <TableHead className="text-right">Area Avg/m²</TableHead>
              <TableHead className="text-right">Deviation</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pricing?.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.title}</TableCell>
                <TableCell>{p.folder}</TableCell>
                <TableCell className="text-right">{eur(p.price_eur)}</TableCell>
                <TableCell className="text-right">
                  {p.price_per_sqm ? eur(p.price_per_sqm) : "—"}
                </TableCell>
                <TableCell className="text-right">
                  {eur(p.area_avg_price_per_sqm)}
                </TableCell>
                <TableCell className="text-right">
                  {pct(p.deviation_pct)}
                </TableCell>
                <TableCell>
                  <Badge
                    className={statusColors[p.pricing_status] ?? statusColors.unknown}
                    variant="secondary"
                  >
                    {p.pricing_status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-red-600"
                    onClick={() => handleDelete(p.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
