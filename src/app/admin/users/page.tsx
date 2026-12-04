"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { formatLabel } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from "@/components/ui/primitives";

interface UserRow {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "ACTIVE" | "SUSPENDED" | "DELETED";
  xp: number;
  level: number;
  createdAt: string;
  lastLoginAt: string | null;
  _count: { attempts: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (roleFilter) params.set("role", roleFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const json = await res.json();
      if (res.ok) {
        setUsers(json.data.users);
        setTotal(json.data.total);
      }
    } finally {
      setLoading(false);
    }
  }, [q, roleFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function updateUser(id: string, payload: Record<string, unknown>, label: string) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Operation failed.");
      return;
    }
    toast.success(label);
    void loadUsers();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
        <p className="text-sm text-muted-foreground">
          Manage registered learners and administrators ({total} total accounts).
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle>Accounts Directory</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Input
              placeholder="Search name, username, email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-60"
            />
            <Select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-36"
            >
              <option value="">All Roles</option>
              <option value="USER">Learner</option>
              <option value="ADMIN">Administrator</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading accounts...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">User</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Progress</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <p className="font-medium">{u.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          @{u.username} · {u.email}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>
                          {u.role === "ADMIN" ? "Administrator" : "Learner"}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            u.status === "ACTIVE"
                              ? "success"
                              : u.status === "SUSPENDED"
                                ? "destructive"
                                : "outline"
                          }
                        >
                          {formatLabel(u.status)}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-muted-foreground">
                        Lvl {u.level} · {u.xp} XP · {u._count.attempts} attempts
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateUser(
                                u.id,
                                { status: u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" },
                                u.status === "ACTIVE" ? "Account suspended." : "Account reactivated."
                              )
                            }
                          >
                            {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateUser(
                                u.id,
                                { revokeSessions: true },
                                "All active sessions revoked."
                              )
                            }
                          >
                            Revoke Sessions
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
