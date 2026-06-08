import { Sparkles } from "lucide-react";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-brand-600 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles className="h-6 w-6" />
          AI Recruiter Outreach
        </div>
        <div className="space-y-4">
          <h1 className="text-3xl font-bold leading-tight">
            Personalized recruiter emails, written by Claude.
          </h1>
          <p className="max-w-md text-brand-100">
            Upload your resume, paste a job description, and send a tailored
            outreach email in seconds — straight from your Gmail.
          </p>
        </div>
        <p className="text-sm text-brand-200">
          © {new Date().getFullYear()} AI Recruiter Outreach
        </p>
      </div>

      {/* Form panel */}
      <div className="flex w-full flex-col justify-center px-6 py-12 lg:w-1/2">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8">
            <div className="mb-4 flex items-center gap-2 text-brand-600 lg:hidden">
              <Sparkles className="h-6 w-6" />
              <span className="font-semibold">AI Recruiter Outreach</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
