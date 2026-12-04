"use client";

import { useEffect, useState, useCallback } from "react";
import { formatLabel } from "@/lib/utils";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

interface AuditRow {
  id: string;
  action: string;
  resource: string;
  resourceId: string | null;
  reason: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor: { username: string; email: string } | null;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [action, setAction] = useState("");

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (action) params.set("action", action);
    const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
    const json = await res.json();
    if (res.ok) setLogs(json.data.logs);
  }, [action]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Administrative Audit Logs</h1>
        <p className="text-sm text-muted-foreground">
          Append-only security and administration log with automatic credential redaction.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Recent Audit Events ({logs.length})</CardTitle>
          <Input
            placeholder="Filter by action..."
            value={action}
            onChange={(e) => setAction(e.target.value)}
            className="w-60"
          />
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Resource</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Reason</th>
                  <th className="py-2">Timestamp (UTC)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2.5 pr-3"><Badge variant="secondary">{formatLabel(l.action)}</Badge></td>
                    <td className="py-2.5 pr-3 font-mono">{l.resource}</td>
                    <td className="py-2.5 pr-3">{l.actor?.username ?? "System"}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{l.reason ?? "—"}</td>
                    <td className="py-2.5 text-muted-foreground">
                      {l.createdAt.slice(0, 19).replace("T", " ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
