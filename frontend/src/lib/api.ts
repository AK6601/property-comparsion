const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

export interface Property {
  id: number;
  title: string;
  location: string;
  folder: string;
  price: number;
  currency: string;
  price_eur: number;
  size_sqm: number;
  rooms: number | null;
  age_years: number | null;
  hausgeld: number | null;
  hausgeld_currency: string;
  hausgeld_eur: number | null;
  address: string | null;
  url: string | null;
  notes: string | null;
  vault_path: string;
}

export interface AreaStat {
  folder: string;
  count: number;
  avg_price: number;
  avg_price_per_sqm: number;
  min_price: number;
  max_price: number;
  avg_size: number;
}

export interface GlobalStats {
  total_properties: number;
  global_avg_price: number;
  global_avg_price_per_sqm: number;
  total_areas: number;
}

export interface PricingProperty extends Property {
  price_per_sqm: number | null;
  area_avg_price_per_sqm: number;
  deviation_pct: number | null;
  pricing_status: "underpriced" | "overpriced" | "fair" | "unknown";
}

export interface CompareResult {
  property_a: Property;
  property_b: Property;
  deltas: Record<string, string>;
}

export interface SavingsResult {
  target_price: number;
  future_price: number;
  current_savings: number;
  future_value_of_savings: number;
  gap: number;
  required_monthly_savings: number;
  total_contributed: number;
  total_interest_earned: number;
  months: number;
}

export const api = {
  getProperties: () => fetchJson<Property[]>("/api/properties/"),
  deleteProperty: (id: number) => fetchJson<{ status: string }>(`/api/properties/${id}`, { method: "DELETE" }),
  getProperty: (id: number) => fetchJson<Property>(`/api/properties/${id}`),
  getAreaStats: () => fetchJson<AreaStat[]>("/api/stats/areas"),
  getGlobalStats: () => fetchJson<GlobalStats>("/api/stats/global"),
  getPricing: () => fetchJson<PricingProperty[]>("/api/stats/pricing"),
  compare: (a: number, b: number) =>
    fetchJson<CompareResult>(`/api/compare/?a=${a}&b=${b}`),
  compareAI: (a: number, b: number) =>
    fetchJson<{ insights: string }>(`/api/compare/ai?a=${a}&b=${b}`),
  calculateSavings: (body: {
    target_property_id: number;
    time_horizon_years: number;
    annual_appreciation_pct: number;
    current_savings: number;
    monthly_return_pct: number;
  }) =>
    fetchJson<SavingsResult>("/api/savings/", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  getFolders: () => fetchJson<string[]>("/api/ingest/folders"),
  ingest: (url: string, folder: string) =>
    fetchJson<{ status: string; file: string }>("/api/ingest/", {
      method: "POST",
      body: JSON.stringify({ url, folder }),
    }),
  triggerSync: () =>
    fetchJson<{ status: string }>("/api/sync/trigger", { method: "POST" }),
};
