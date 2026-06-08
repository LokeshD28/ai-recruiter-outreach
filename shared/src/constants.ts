/**
 * Shared constants used by both the backend and the frontend.
 */

export const OUTREACH_STATUS = {
  DRAFT: "DRAFT",
  GENERATED: "GENERATED",
  SENT: "SENT",
  FAILED: "FAILED",
} as const;

export type OutreachStatus =
  (typeof OUTREACH_STATUS)[keyof typeof OUTREACH_STATUS];

export const HISTORY_STATUS = {
  SENT: "SENT",
  FAILED: "FAILED",
} as const;

export type HistoryStatus =
  (typeof HISTORY_STATUS)[keyof typeof HISTORY_STATUS];

export const EMAIL_TONES = [
  "professional",
  "enthusiastic",
  "concise",
  "warm",
] as const;

export type EmailTone = (typeof EMAIL_TONES)[number];

/** Max resume upload size in megabytes (mirrors backend MAX_UPLOAD_MB default). */
export const DEFAULT_MAX_UPLOAD_MB = 10;
