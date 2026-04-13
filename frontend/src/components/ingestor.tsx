"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Check } from "lucide-react";

export function Ingestor() {
  const [url, setUrl] = useState("");
  const [folders, setFolders] = useState<string[]>([]);
  const [folder, setFolder] = useState("Uncategorized");
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolder, setNewFolder] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchFolders = async () => {
    try {
      const data = await api.getFolders();
      setFolders(data);
      if (!data.includes(folder)) {
        setFolder(data[0] || "Uncategorized");
      }
    } catch (e) {
      console.error("Failed to fetch folders", e);
    }
  };

  useEffect(() => {
    fetchFolders();
  }, []);

  const handleAddFolder = () => {
    if (newFolder.trim() && !folders.includes(newFolder.trim())) {
      const name = newFolder.trim();
      setFolders(prev => [...prev, name].sort());
      setFolder(name);
      setIsAddingFolder(false);
      setNewFolder("");
    }
  };

  const handleIngest = async () => {
    if (!url.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await api.ingest(url, folder);
      setResult(`Successfully ingested to: ${res.file}`);
      setUrl("");
      // Refresh folders in case a new one was created
      fetchFolders();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Ingestion failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>URL Ingestor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Paste a real estate listing URL (ImmoScout24, Suumo, etc.). The AI will
          extract property data and save it to the Obsidian vault.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <Label htmlFor="url">Listing URL</Label>
            <Input
              id="url"
              type="url"
              placeholder="https://www.immobilienscout24.de/expose/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div>
            <Label>Target Folder</Label>
            {isAddingFolder ? (
              <div className="flex gap-1">
                <Input
                  placeholder="New category..."
                  value={newFolder}
                  onChange={(e) => setNewFolder(e.target.value)}
                  className="h-9"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleAddFolder()}
                />
                <Button size="icon" variant="ghost" className="h-9 w-9" onClick={handleAddFolder}>
                  <Check className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" className="h-9 w-9 text-muted-foreground" onClick={() => setIsAddingFolder(false)}>
                  ×
                </Button>
              </div>
            ) : (
              <div className="flex gap-1">
                <Select value={folder} onValueChange={(v) => v && setFolder(v)}>
                  <SelectTrigger className="flex-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {folders.map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button size="icon" variant="outline" className="h-9 w-9" onClick={() => setIsAddingFolder(true)}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
          <Button onClick={handleIngest} disabled={loading || !url.trim()}>
            {loading ? "Ingesting..." : "Ingest Listing"}
          </Button>
        </div>
        {result && (
          <div className="p-3 bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200 rounded-md text-sm">
            {result}
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 rounded-md text-sm">
            {error}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
