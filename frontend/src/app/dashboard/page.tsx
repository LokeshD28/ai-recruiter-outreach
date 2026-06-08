"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Inbox, PenLine } from "lucide-react";
import type { OutreachJob } from "shared";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { formatDate } from "@/lib/utils";
import { StatsCards } from "@/components/StatsCards";
import { GmailConnectCard } from "@/components/GmailConnectCard";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";

interface Stats {
  resumes: number;
  totalJobs: number;
  sent: number;
  failed: number;
  drafts: number;
}

export default function DashboardPage() {
  const toast = useToast();
  const router = useRouter();
  const [stats, setStats] = useState<Stats | null>(null);
  const [jobs, setJobs] = useState<OutreachJob[]>([]);
  const [loading, setLoading] = useState(true);

  // Surface the result of the Gmail OAuth redirect (?gmail=connected|error).
  // Read from window rather than useSearchParams to avoid a Suspense boundary.
  useEffect(() => {
    const gmail = new URLSearchParams(window.location.search).get("gmail");
    if (gmail === "connected") {
      toast.success("Gmail connected successfully!");
      router.replace("/dashboard");
    } else if (gmail === "error") {
      toast.error("Gmail connection failed. Please try again.");
      router.replace("/dashboard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    Promise.all([api.stats(), api.listJobs()])
      .then(([s, j]) => {
        setStats(s.stats);
        setJobs(j.jobs);
      })
      .catch(() => toast.error("Failed to load dashboard"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {stats && <StatsCards stats={stats} />}

      <GmailConnectCard />

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Recent outreach</CardTitle>
          <Link href="/dashboard/history" className="text-sm font-medium text-brand-600 hover:underline">
            View all
          </Link>
        </CardHeader>
        <CardBody className="p-0">
          {jobs.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-slate-100">
              {jobs.slice(0, 6).map((job) => (
                <li
                  key={job.id}
                  className="flex items-center justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">
                      {job.companyName}
                    </p>
                    <p className="truncate text-sm text-slate-500">
                      {job.recruiterEmail} · {formatDate(job.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={job.status} />
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Inbox className="h-6 w-6" />
      </span>
      <div>
        <p className="font-medium text-slate-900">No outreach yet</p>
        <p className="text-sm text-slate-500">
          Generate your first personalized recruiter email.
        </p>
      </div>
      <Link href="/dashboard/new">
        <Button>
          <PenLine className="h-4 w-4" /> New Outreach
          <ArrowRight className="h-4 w-4" />
        </Button>
      </Link>
    </div>
  );
}
