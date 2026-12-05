"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/Modal";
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
  const [totpQrDataUrl, setTotpQrDataUrl] = useState<string | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [showDisable2faModal, setShowDisable2faModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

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
      setTotpQrDataUrl(json.data.qrDataUrl ?? null);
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
    setTotpQrDataUrl(null);
    setTotpCode("");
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
            <Button variant="outline" onClick={() => setShowDisable2faModal(true)}>
              Disable Two-Factor Authentication
            </Button>
          ) : null}
          {totpSecret ? (
            <div className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                {totpQrDataUrl ? (
                  <div className="shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={totpQrDataUrl}
                      alt="Authenticator app QR code"
                      className="h-36 w-36 rounded-lg border border-border bg-white p-2"
                    />
                  </div>
                ) : null}
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Scan the QR code with Google Authenticator, Authy, or 1Password — or enter this setup key manually:
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="block flex-1 truncate rounded bg-muted px-2.5 py-2 font-mono text-xs">
                      {totpSecret}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(totpSecret);
                          setCopiedSecret(true);
                          toast.success("Setup key copied.");
                          setTimeout(() => setCopiedSecret(false), 2000);
                        } catch {
                          toast.error("Unable to copy to clipboard.");
                        }
                      }}
                    >
                      {copiedSecret ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedSecret ? "Copied" : "Copy"}
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Input
                      placeholder="6-digit verification code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      className="w-48"
                    />
                    <Button onClick={enable2fa}>Verify &amp; Enable</Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setTotpSecret(null);
                        setTotpQrDataUrl(null);
                        setTotpCode("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          {recoveryCodes.length > 0 ? (
            <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">Save these one-time recovery codes securely (shown once):</p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(recoveryCodes.join("\n"));
                      toast.success("Recovery codes copied to clipboard.");
                    } catch {
                      toast.error("Unable to copy recovery codes.");
                    }
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy All
                </Button>
              </div>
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
            onClick={() => setShowDeleteAccountModal(true)}
          >
            Delete Account
          </Button>
        </CardContent>
      </Card>

      <Modal
        open={showDisable2faModal}
        onClose={() => setShowDisable2faModal(false)}
        title="Disable Two-Factor Authentication"
        description="Your account will rely on your password alone until you re-enable an authenticator app."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowDisable2faModal(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                const res = await fetch("/api/user/settings", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "disable_2fa" }),
                });
                if (res.ok) {
                  setTotpEnabled(false);
                  setRecoveryCodes([]);
                  setShowDisable2faModal(false);
                  toast.success("Two-factor authentication disabled.");
                }
              }}
            >
              Disable 2FA
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          Are you sure you want to remove authenticator app protection from your QuizApp account?
        </p>
      </Modal>

      <Modal
        open={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
        title="Permanently Delete Account"
        description="This action revokes all active sessions, anonymizes your profile, and cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowDeleteAccountModal(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={deletingAccount}
              onClick={async () => {
                setDeletingAccount(true);
                try {
                  const res = await fetch("/api/user/settings", { method: "DELETE" });
                  const json = await res.json();
                  if (!res.ok) {
                    toast.error(json?.error?.message ?? "Unable to delete account.");
                    return;
                  }
                  toast.success("Account deleted and anonymized.");
                  window.location.assign("/");
                } finally {
                  setDeletingAccount(false);
                }
              }}
            >
              {deletingAccount ? "Deleting..." : "Confirm Account Deletion"}
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted-foreground">
          We recommend downloading your personal learning data archive first if you want a copy of
          your history. Proceed with permanent account deletion?
        </p>
      </Modal>
    </div>
  );
}
