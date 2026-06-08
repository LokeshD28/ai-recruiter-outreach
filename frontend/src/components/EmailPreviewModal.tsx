"use client";

import { useEffect, useState } from "react";
import { Pencil, RefreshCw, Send } from "lucide-react";
import { EMAIL_TONES, type EmailTone, type GeneratedEmail, type OutreachJob } from "shared";
import { api, ApiClientError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";

interface EmailPreviewModalProps {
  open: boolean;
  onClose: () => void;
  job: OutreachJob;
  email: GeneratedEmail;
  gmailConnected: boolean;
  onSent: () => void;
}

export function EmailPreviewModal({
  open,
  onClose,
  job,
  email,
  gmailConnected,
  onSent,
}: EmailPreviewModalProps) {
  const toast = useToast();
  const [currentEmail, setCurrentEmail] = useState<GeneratedEmail>(email);
  const [subject, setSubject] = useState(email.subject);
  const [body, setBody] = useState(email.body);
  const [editing, setEditing] = useState(false);
  const [tone, setTone] = useState<EmailTone>("professional");
  const [regenerating, setRegenerating] = useState(false);
  const [sending, setSending] = useState(false);

  // Keep local state in sync when a new email is passed in.
  useEffect(() => {
    setCurrentEmail(email);
    setSubject(email.subject);
    setBody(email.body);
    setEditing(false);
  }, [email]);

  const dirty = subject !== currentEmail.subject || body !== currentEmail.body;

  async function regenerate() {
    setRegenerating(true);
    try {
      const { email: fresh } = await api.regenerate(job.id, { tone });
      setCurrentEmail(fresh);
      setSubject(fresh.subject);
      setBody(fresh.body);
      setEditing(false);
      toast.success(`Regenerated (v${fresh.version})`);
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Regeneration failed",
      );
    } finally {
      setRegenerating(false);
    }
  }

  async function saveEdits(): Promise<GeneratedEmail | null> {
    try {
      const { email: updated } = await api.updateEmail(currentEmail.id, {
        subject,
        body,
      });
      setCurrentEmail(updated);
      setEditing(false);
      return updated;
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not save edits",
      );
      return null;
    }
  }

  async function send() {
    if (!gmailConnected) {
      toast.error("Connect your Gmail account first (Dashboard → Gmail).");
      return;
    }
    setSending(true);
    try {
      // Persist any pending edits, then send.
      await api.sendEmail(currentEmail.id, { subject, body });
      toast.success(`Email sent to ${job.recruiterEmail}`);
      onSent();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Failed to send email",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Review your outreach email"
      description={`To ${job.recruiterEmail} · ${job.companyName}`}
      size="xl"
      footer={
        <>
          <div className="mr-auto flex items-center gap-2">
            <Select
              name="tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as EmailTone)}
              options={EMAIL_TONES.map((t) => ({
                value: t,
                label: t[0].toUpperCase() + t.slice(1),
              }))}
              className="h-9 w-36 py-1.5"
            />
            <Button
              variant="outline"
              size="sm"
              loading={regenerating}
              onClick={regenerate}
            >
              <RefreshCw className="h-4 w-4" /> Regenerate
            </Button>
          </div>
          {editing && (
            <Button
              variant="ghost"
              size="sm"
              disabled={!dirty}
              onClick={saveEdits}
            >
              Save edits
            </Button>
          )}
          <Button size="md" loading={sending} onClick={send}>
            <Send className="h-4 w-4" /> Send email
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Model: {currentEmail.model} · v{currentEmail.version}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            <Pencil className="h-4 w-4" />
            {editing ? "Done editing" : "Edit"}
          </Button>
        </div>

        {editing ? (
          <>
            <Input
              label="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <Textarea
              label="Body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="min-h-[320px] font-mono text-[13px]"
            />
          </>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
              <p className="text-xs text-slate-500">Subject</p>
              <p className="font-medium text-slate-900">{subject}</p>
            </div>
            <div className="scroll-thin max-h-[420px] overflow-y-auto whitespace-pre-wrap px-4 py-4 text-sm leading-relaxed text-slate-800">
              {body}
            </div>
          </div>
        )}

        {!gmailConnected && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-700">
            Connect your Gmail account on the Dashboard to send this email.
          </p>
        )}
      </div>
    </Modal>
  );
}
