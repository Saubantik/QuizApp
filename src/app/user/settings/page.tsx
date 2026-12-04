"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";

interface SessionItem {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

export default function UserSettingsPage() {
  const [fullName, setFullName] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data?.user) {
          setFullName(j.data.user.fullName);
          setTimezone(j.data.user.timezone);
          setTotpEnabled(Boolean(j.data.user.totpEnabled));
        }
      });
    fetch("/api/auth/sessions")
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) {
          setSessions(j.data.sessions);
          setCurrentSessionId(j.data.currentSessionId);
        }
      });
  }, []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/user/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, timezone }),
    });
    if (res.ok) toast.success("Profile preferences saved.");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/user/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "change_password", currentPassword, newPassword }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Password update failed.");
      return;
    }
    toast.success("Password changed successfully.");
    setCurrentPassword("");
    setNewPassword("");
  }

  async function start2fa() {
    const res = await fetch("/api/user/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup_2fa" }),
    });
    const json = await res.json();
    if (res.ok) {
      setTotpSecret(json.data.secret);
    }
  }

  async function enable2fa() {
    const res = await fetch("/api/user/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "enable_2fa", code: totpCode }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json?.error?.message ?? "Invalid 2FA code.");
      return;
    }
    setTotpEnabled(true);
    setTotpSecret(null);
    setRecoveryCodes(json.data.recoveryCodes ?? []);
    toast.success("Two-factor authentication enabled!");
  }

  async function revokeOthers() {
    await fetch("/api/auth/sessions?sessionId=others", { method: "DELETE" });
    toast.success("Signed out from all other devices.");
    setSessions((s) => s.filter((x) => x.id === currentSessionId));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile &amp; Account Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, password, two-factor authentication, and active sessions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Full Name</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Time Zone</Label>
              <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">Save Profile</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Current Password</Label>
              <Input type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <Input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="outline">Update Password</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Two-Factor Authentication (Authenticator App)</CardTitle>
          <CardDescription>
            Status: {totpEnabled ? "Enabled" : "Not enabled"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {!totpEnabled && !totpSecret ? (
            <Button variant="outline" onClick={start2fa}>Configure Authenticator App</Button>
          ) : null}
          {totpEnabled ? (
            <Button
              variant="outline"
              onClick={async () => {
                if (!window.confirm("Disable two-factor authentication on your account?")) return;
                const res = await fetch("/api/user/settings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "disable_2fa" }),
                });
                if (res.ok) {
                  setTotpEnabled(false);
                  setRecoveryCodes([]);
                  toast.success("Two-factor authentication disabled.");
                }
              }}
            >
              Disable Two-Factor Authentication
            </Button>
          ) : null}
          {totpSecret ? (
            <div className="space-y-3 rounded-md border border-border p-4">
              <p className="text-xs text-muted-foreground">
                Enter this setup key into Google Authenticator, Authy, or 1Password, then enter the 6-digit verification code:
              </p>
              <code className="block rounded bg-muted p-2 font-mono text-xs">{totpSecret}</code>
              <div className="flex gap-2">
                <Input placeholder="6-digit code" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} className="w-40" />
                <Button onClick={enable2fa}>Verify &amp; Enable</Button>
              </div>
            </div>
          ) : null}
          {recoveryCodes.length > 0 ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
              <p className="font-semibold">Save these one-time recovery codes securely (shown once):</p>
              <div className="mt-2 grid grid-cols-2 gap-1 font-mono">
                {recoveryCodes.map((c) => <span key={c}>{c}</span>)}
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Active Sessions ({sessions.length})</CardTitle>
            <CardDescription>Revoke other browser sessions signed into your account.</CardDescription>
          </div>
          <Button size="sm" variant="outline" onClick={revokeOthers}>
            Sign Out Other Devices
          </Button>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between rounded border border-border px-3 py-2">
              <span className="truncate">{s.userAgent ?? "Browser session"}</span>
              <span className="shrink-0 text-muted-foreground">
                {s.id === currentSessionId ? "Current device" : s.createdAt.slice(0, 10)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Privacy, Data Export &amp; Account Deletion</CardTitle>
          <CardDescription>
            Download a JSON archive of your personal learning data or permanently deactivate and anonymize your account.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => window.location.assign("/api/user/export")}
          >
            Export My Personal Data (JSON)
          </Button>
          <Button
            variant="destructive"
            onClick={async () => {
              if (
                !window.confirm(
                  "Are you sure you want to permanently delete and anonymize your account? This revokes all sessions and cannot be undone."
                )
              ) {
                return;
              }
              const res = await fetch("/api/user/settings", { method: "DELETE" });
              const json = await res.json();
              if (!res.ok) {
                toast.error(json?.error?.message ?? "Unable to delete account.");
                return;
              }
              toast.success("Account deleted and anonymized.");
              window.location.assign("/");
            }}
          >
            Delete Account
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
