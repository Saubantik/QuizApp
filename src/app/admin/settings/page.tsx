"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

interface SettingRow {
  key: string;
  valueJson: unknown;
  description: string | null;
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingRow[]>([]);

  async function load() {
    const res = await fetch("/api/admin/settings");
    const json = await res.json();
    if (res.ok) setSettings(json.data.settings);
  }

  useEffect(() => {
    void load();
  }, []);

  async function toggleBoolean(setting: SettingRow) {
    const next = !Boolean(setting.valueJson);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: setting.key, value: next }),
    });
    if (res.ok) {
      toast.success(`Updated ${formatLabel(setting.key)}.`);
      void load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Platform Settings &amp; Feature Flags</h1>
        <p className="text-sm text-muted-foreground">
          Control registration, guest access, leaderboards, and certificates. Changes are audited.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Runtime Configuration</CardTitle>
          <CardDescription>Configure global platform access, learning modules, and maintenance settings.</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          {settings.map((s) => (
            <div key={s.key} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium">{formatLabel(s.key)}</p>
                <p className="text-xs text-muted-foreground">{s.description}</p>
              </div>
              {typeof s.valueJson === "boolean" ? (
                <Button
                  size="sm"
                  variant={s.valueJson ? "default" : "outline"}
                  onClick={() => toggleBoolean(s)}
                >
                  {s.valueJson ? "Enabled" : "Disabled"}
                </Button>
              ) : (
                <span className="font-mono text-sm font-semibold">{String(s.valueJson)}</span>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
