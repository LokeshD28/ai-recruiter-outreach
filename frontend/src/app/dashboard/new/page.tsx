"use client";

import { OutreachForm } from "@/components/OutreachForm";

export default function NewOutreachPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">
          Create a new outreach email
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Upload your resume, paste the job description, and let Claude write a
          tailored email you can review and send.
        </p>
      </div>
      <OutreachForm />
    </div>
  );
}
