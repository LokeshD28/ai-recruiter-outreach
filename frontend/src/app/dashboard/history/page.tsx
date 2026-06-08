"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { History as HistoryIcon, PenLine } from "lucide-react";
import type { OutreachHistoryItem } from "shared";
import { api } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { HistoryTable } from "@/components/HistoryTable";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";

const PAGE_SIZE = 20;

export default function HistoryPage() {
  const toast = useToast();
  const [items, setItems] = useState<OutreachHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .history(page, PAGE_SIZE)
      .then((res) => {
        setItems(res.items);
        setTotal(res.total);
      })
      .catch(() => toast.error("Failed to load history"))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <HistoryIcon className="h-6 w-6" />
        </span>
        <div>
          <p className="font-medium text-slate-900">No emails sent yet</p>
          <p className="text-sm text-slate-500">
            Your sent and failed outreach attempts will appear here.
          </p>
        </div>
        <Link href="/dashboard/new">
          <Button>
            <PenLine className="h-4 w-4" /> New Outreach
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <HistoryTable items={items} />

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages} · {total} total
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
