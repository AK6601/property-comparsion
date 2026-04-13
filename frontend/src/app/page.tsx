"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DashboardOverview } from "@/components/dashboard-overview";
import { ComparisonView } from "@/components/comparison-view";
import { SavingsSimulator } from "@/components/savings-simulator";
import { PricingTable } from "@/components/pricing-table";
import { Ingestor } from "@/components/ingestor";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function Home() {
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      await api.triggerSync();
      setSyncMsg("Vault synced successfully. Reloading...");
      setTimeout(() => window.location.reload(), 1000);
    } catch (e) {
      setSyncMsg(
        `Sync failed: ${e instanceof Error ? e.message : "Unknown error"}`
      );
      setSyncing(false);
    }
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Housing Planning Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Obsidian Vault-powered property comparison and savings planning
            </p>
          </div>
          <div className="flex items-center gap-3">
            {syncMsg && (
              <span
                className={`text-sm ${syncMsg.startsWith("Sync failed") ? "text-red-600" : "text-green-600"}`}
              >
                {syncMsg}
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleSync}
              disabled={syncing}
            >
              {syncing ? "Syncing..." : "Re-sync Vault"}
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="dashboard" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
            <TabsTrigger value="compare">Compare</TabsTrigger>
            <TabsTrigger value="savings">Savings</TabsTrigger>
            <TabsTrigger value="pricing">Pricing</TabsTrigger>
            <TabsTrigger value="ingest">Ingestor</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <DashboardOverview />
          </TabsContent>

          <TabsContent value="compare">
            <ComparisonView />
          </TabsContent>

          <TabsContent value="savings">
            <SavingsSimulator />
          </TabsContent>

          <TabsContent value="pricing">
            <PricingTable />
          </TabsContent>

          <TabsContent value="ingest">
            <Ingestor />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  );
}
