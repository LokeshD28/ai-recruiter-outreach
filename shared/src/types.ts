import type { EmailTone, HistoryStatus, OutreachStatus } from "./constants";

/* ===========================================================
 * Domain entities (serialized form sent over the API)
 * =========================================================== */

export interface User {
  id: string;
  email: string;
  name: string;
  googleConnected: boolean;
  googleEmail: string | null;
  createdAt: string;
}

export interface Resume {
  id: string;
  userId: string;
  fileName: string;
  sizeBytes: number;
  /** Present on detail responses, omitted from list responses. */
  extractedText?: string;
  textPreview: string;
  createdAt: string;
}

export interface GeneratedEmail {
  id: string;
  outreachJobId: string;
  subject: string;
  body: string;
  model: string;
  version: number;
  isSent: boolean;
  createdAt: string;
}

export interface OutreachJob {
  id: string;
  userId: string;
  resumeId: string;
  companyName: string;
  recruiterEmail: string;
  jobDescription: string;
  status: OutreachStatus;
  createdAt: string;
  updatedAt: string;
  resume?: Resume;
  latestEmail?: GeneratedEmail | null;
}

export interface OutreachHistoryItem {
  id: string;
  outreachJobId: string;
  companyName: string;
  recruiterEmail: string;
  subject: string;
  body: string;
  status: HistoryStatus;
  gmailMessageId: string | null;
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

/* ===========================================================
 * API request payloads (DTOs)
 * =========================================================== */

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface GenerateEmailRequest {
  resumeId: string;
  companyName: string;
  recruiterEmail: string;
  jobDescription: string;
  tone?: EmailTone;
  /** Optional free-form guidance the user can add ("mention my AWS certs"). */
  additionalNotes?: string;
}

export interface RegenerateEmailRequest {
  tone?: EmailTone;
  additionalNotes?: string;
}

export interface UpdateEmailRequest {
  subject: string;
  body: string;
}

export interface SendEmailRequest {
  /** Allow the user to send edits without persisting a new generation first. */
  subject?: string;
  body?: string;
}

/* ===========================================================
 * API response envelopes
 * =========================================================== */

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiError {
  success: false;
  error: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export interface AuthResponse {
  token: string;
  user: User;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
