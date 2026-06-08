import { FileText, MailCheck, Send, XCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";

interface Stats {
  resumes: number;
  totalJobs: number;
  sent: number;
  failed: number;
  drafts: number;
}

export function StatsCards({ stats }: { stats: Stats }) {
  const items = [
    {
      label: "Resumes",
      value: stats.resumes,
      icon: FileText,
      color: "text-brand-600 bg-brand-50",
    },
    {
      label: "Emails Sent",
      value: stats.sent,
      icon: MailCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "In Progress",
      value: stats.drafts,
      icon: Send,
      color: "text-amber-600 bg-amber-50",
    },
    {
      label: "Failed",
      value: stats.failed,
      icon: XCircle,
      color: "text-red-600 bg-red-50",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-5">
            <div className={`mb-3 inline-flex rounded-lg p-2 ${item.color}`}>
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{item.value}</p>
            <p className="text-sm text-slate-500">{item.label}</p>
          </Card>
        );
      })}
    </div>
  );
}
