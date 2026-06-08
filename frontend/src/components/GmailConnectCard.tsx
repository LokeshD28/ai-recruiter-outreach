"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Unplug } from "lucide-react";
import { api, ApiClientError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function GmailConnectCard() {
  const toast = useToast();
  const { refreshUser } = useAuth();
  const [status, setStatus] = useState<{
    connected: boolean;
    email: string | null;
    configured: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setStatus(await api.googleStatus());
    } catch {
      setStatus({ connected: false, email: null, configured: false });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function connect() {
    setBusy(true);
    try {
      const { url } = await api.googleConnectUrl();
      window.location.href = url;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not start Gmail connect",
      );
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    try {
      await api.googleDisconnect();
      await refreshUser();
      await load();
      toast.success("Gmail disconnected");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not disconnect",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!status) return null;

  return (
    <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <Mail className="h-5 w-5" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-slate-900">Gmail</h3>
            {status.connected ? (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" /> Connected
              </Badge>
            ) : (
              <Badge tone="warning">Not connected</Badge>
            )}
          </div>
          <p className="mt-0.5 text-sm text-slate-500">
            {!status.configured
              ? "Gmail sending is not configured on the server."
              : status.connected
                ? `Sending as ${status.email}`
                : "Connect your Gmail to send outreach emails."}
          </p>
        </div>
      </div>

      {status.configured &&
        (status.connected ? (
          <Button
            variant="outline"
            size="sm"
            loading={busy}
            onClick={disconnect}
          >
            <Unplug className="h-4 w-4" /> Disconnect
          </Button>
        ) : (
          <Button size="sm" loading={busy} onClick={connect}>
            Connect Gmail
          </Button>
        ))}
    </Card>
  );
}
