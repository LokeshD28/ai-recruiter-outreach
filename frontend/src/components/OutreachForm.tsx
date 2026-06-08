"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Building2, Mail, Sparkles } from "lucide-react";
import {
  EMAIL_TONES,
  type EmailTone,
  type GeneratedEmail,
  type OutreachJob,
  type Resume,
} from "shared";
import { api, ApiClientError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { ResumeUpload } from "@/components/ResumeUpload";
import { EmailPreviewModal } from "@/components/EmailPreviewModal";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";

export function OutreachForm() {
  const toast = useToast();

  const [resume, setResume] = useState<Resume | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [recruiterEmail, setRecruiterEmail] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [tone, setTone] = useState<EmailTone>("professional");
  const [additionalNotes, setAdditionalNotes] = useState("");

  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<{
    job: OutreachJob;
    email: GeneratedEmail;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [gmailConnected, setGmailConnected] = useState(false);

  useEffect(() => {
    api
      .googleStatus()
      .then((s) => setGmailConnected(s.connected))
      .catch(() => setGmailConnected(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!resume) {
      toast.error("Please upload or select a resume first");
      return;
    }
    if (jobDescription.trim().length < 20) {
      toast.error("Please paste a fuller job description");
      return;
    }

    setGenerating(true);
    try {
      const res = await api.generate({
        resumeId: resume.id,
        companyName,
        recruiterEmail,
        jobDescription,
        tone,
        additionalNotes: additionalNotes.trim() || undefined,
      });
      setResult(res);
      setPreviewOpen(true);
      toast.success("Email generated — review and send");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Generation failed",
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-5">
        {/* Left: resume */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>1. Resume</CardTitle>
            </CardHeader>
            <CardBody>
              <ResumeUpload
                selectedResumeId={resume?.id ?? null}
                onSelect={setResume}
              />
            </CardBody>
          </Card>
        </div>

        {/* Right: job + recruiter details */}
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle>2. Recruiter & role</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Company name"
                  name="companyName"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Corp"
                />
                <Input
                  label="Recruiter email"
                  name="recruiterEmail"
                  type="email"
                  required
                  value={recruiterEmail}
                  onChange={(e) => setRecruiterEmail(e.target.value)}
                  placeholder="jordan@acme.com"
                />
              </div>
              <Textarea
                label="Job description"
                name="jobDescription"
                required
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the full job description here…"
                className="min-h-[180px]"
                hint="The more detail you paste, the more tailored the email."
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. Personalize</CardTitle>
            </CardHeader>
            <CardBody className="space-y-4">
              <Select
                label="Tone"
                name="tone"
                value={tone}
                onChange={(e) => setTone(e.target.value as EmailTone)}
                options={EMAIL_TONES.map((t) => ({
                  value: t,
                  label: t[0].toUpperCase() + t.slice(1),
                }))}
              />
              <Textarea
                label="Additional notes (optional)"
                name="additionalNotes"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="e.g. Mention my AWS certification and that I can start immediately."
                className="min-h-[90px]"
              />
            </CardBody>
          </Card>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Building2 className="h-4 w-4" /> {companyName || "Company"}
              <span className="text-slate-300">·</span>
              <Mail className="h-4 w-4" /> {recruiterEmail || "recruiter@…"}
            </p>
            <Button
              type="submit"
              size="lg"
              loading={generating}
              disabled={!resume}
            >
              <Sparkles className="h-4 w-4" />
              {generating ? "Generating with Claude…" : "Generate email"}
            </Button>
          </div>
        </div>
      </form>

      {result && (
        <EmailPreviewModal
          open={previewOpen}
          onClose={() => setPreviewOpen(false)}
          job={result.job}
          email={result.email}
          gmailConnected={gmailConnected}
          onSent={() => setResult(null)}
        />
      )}
    </>
  );
}
