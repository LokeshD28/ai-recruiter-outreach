"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import type { OutreachHistoryItem } from "shared";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";

export function HistoryTable({ items }: { items: OutreachHistoryItem[] }) {
  const [active, setActive] = useState<OutreachHistoryItem | null>(null);

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Company</th>
              <th className="px-5 py-3 font-medium">Recruiter</th>
              <th className="px-5 py-3 font-medium">Subject</th>
              <th className="px-5 py-3 font-medium">Status</th>
              <th className="px-5 py-3 font-medium">Sent</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="px-5 py-3 font-medium text-slate-900">
                  {item.companyName}
                </td>
                <td className="px-5 py-3 text-slate-600">
                  {item.recruiterEmail}
                </td>
                <td className="max-w-xs truncate px-5 py-3 text-slate-600">
                  {item.subject}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={item.status} />
                </td>
                <td className="px-5 py-3 text-slate-500">
                  {formatDate(item.sentAt ?? item.createdAt)}
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    onClick={() => setActive(item)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-brand-600 transition hover:bg-brand-50"
                  >
                    <Eye className="h-4 w-4" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setActive(item)}
            className="flex w-full flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-left"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-900">
                {item.companyName}
              </span>
              <StatusBadge status={item.status} />
            </div>
            <p className="truncate text-sm text-slate-600">{item.subject}</p>
            <p className="text-xs text-slate-500">
              {item.recruiterEmail} · {formatDate(item.sentAt ?? item.createdAt)}
            </p>
          </button>
        ))}
      </div>

      <Modal
        open={Boolean(active)}
        onClose={() => setActive(null)}
        title={active?.subject}
        description={
          active ? `To ${active.recruiterEmail} · ${active.companyName}` : ""
        }
        size="lg"
      >
        {active && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <StatusBadge status={active.status} />
              <span className="text-xs text-slate-500">
                {formatDate(active.sentAt ?? active.createdAt)}
              </span>
            </div>
            {active.status === "FAILED" && active.errorMessage && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
                {active.errorMessage}
              </p>
            )}
            <div className="scroll-thin max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-800">
              {active.body}
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
