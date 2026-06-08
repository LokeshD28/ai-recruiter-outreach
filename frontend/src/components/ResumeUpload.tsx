"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import { CheckCircle2, FileText, Loader2, Trash2, UploadCloud } from "lucide-react";
import type { Resume } from "shared";
import { api, ApiClientError } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { cn, formatBytes, formatDate } from "@/lib/utils";

interface ResumeUploadProps {
  selectedResumeId: string | null;
  onSelect: (resume: Resume) => void;
}

export function ResumeUpload({ selectedResumeId, onSelect }: ResumeUploadProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function loadResumes() {
    try {
      const { resumes } = await api.listResumes();
      setResumes(resumes);
      // Auto-select the newest resume if nothing is selected yet.
      if (!selectedResumeId && resumes[0]) onSelect(resumes[0]);
    } catch {
      toast.error("Could not load your resumes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResumes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFile(file: File) {
    if (file.type !== "application/pdf" && !file.name.endsWith(".pdf")) {
      toast.error("Please upload a PDF file");
      return;
    }
    setUploading(true);
    try {
      const { resume } = await api.uploadResume(file);
      setResumes((prev) => [resume, ...prev]);
      onSelect(resume);
      toast.success("Resume uploaded & text extracted");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Upload failed",
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  async function remove(id: string) {
    try {
      await api.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
      toast.success("Resume deleted");
    } catch (err) {
      toast.error(
        err instanceof ApiClientError ? err.message : "Could not delete resume",
      );
    }
  }

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition",
          dragging
            ? "border-brand-500 bg-brand-50"
            : "border-slate-300 bg-slate-50 hover:border-brand-400 hover:bg-brand-50/50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />
        {uploading ? (
          <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
        ) : (
          <UploadCloud className="h-7 w-7 text-brand-600" />
        )}
        <p className="text-sm font-medium text-slate-700">
          {uploading ? "Uploading & extracting text…" : "Drop your resume PDF here"}
        </p>
        <p className="text-xs text-slate-500">PDF only, up to 10 MB</p>
      </div>

      {/* Existing resumes */}
      {loading ? (
        <p className="text-sm text-slate-500">Loading resumes…</p>
      ) : resumes.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Your resumes
          </p>
          {resumes.map((resume) => {
            const selected = resume.id === selectedResumeId;
            return (
              <div
                key={resume.id}
                onClick={() => onSelect(resume)}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition",
                  selected
                    ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500"
                    : "border-slate-200 bg-white hover:border-slate-300",
                )}
              >
                <FileText className="h-5 w-5 shrink-0 text-slate-400" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {resume.fileName}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatBytes(resume.sizeBytes)} · {formatDate(resume.createdAt)}
                  </p>
                </div>
                {selected && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    remove(resume.id);
                  }}
                  className="rounded p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  aria-label="Delete resume"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
