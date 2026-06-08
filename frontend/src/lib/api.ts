import type {
  ApiResponse,
  AuthResponse,
  GenerateEmailRequest,
  GeneratedEmail,
  LoginRequest,
  OutreachHistoryItem,
  OutreachJob,
  RegenerateEmailRequest,
  RegisterRequest,
  Resume,
  UpdateEmailRequest,
  User,
} from "shared";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

const TOKEN_KEY = "aro_token";

export const tokenStore = {
  get(): string | null {
    if (typeof window === "undefined") return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  set(token: string): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(TOKEN_KEY);
  },
};

/** Thrown for any non-2xx API response. Carries the server error code/message. */
export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, status: number, code: string, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Pass a FormData to send multipart (skips JSON content-type). */
  formData?: FormData;
  signal?: AbortSignal;
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
      signal: options.signal,
    });
  } catch {
    throw new ApiClientError(
      "Could not reach the server. Is the backend running?",
      0,
      "NETWORK_ERROR",
    );
  }

  let payload: ApiResponse<T> | null = null;
  const text = await res.text();
  if (text) {
    try {
      payload = JSON.parse(text) as ApiResponse<T>;
    } catch {
      payload = null;
    }
  }

  if (!res.ok || !payload || payload.success === false) {
    if (res.status === 401) tokenStore.clear();
    const err =
      payload && payload.success === false
        ? payload.error
        : { message: res.statusText || "Request failed", code: "HTTP_ERROR" };
    throw new ApiClientError(
      err.message,
      res.status,
      err.code,
      "details" in err ? err.details : undefined,
    );
  }

  return payload.data;
}

/* ===================== Typed endpoints ===================== */

export const api = {
  // Auth
  register(input: RegisterRequest) {
    return request<AuthResponse>("/auth/register", {
      method: "POST",
      body: input,
    });
  },
  login(input: LoginRequest) {
    return request<AuthResponse>("/auth/login", {
      method: "POST",
      body: input,
    });
  },
  me() {
    return request<{ user: User }>("/auth/me");
  },

  // Resumes
  uploadResume(file: File) {
    const fd = new FormData();
    fd.append("resume", file);
    return request<{ resume: Resume }>("/resumes", {
      method: "POST",
      formData: fd,
    });
  },
  listResumes() {
    return request<{ resumes: Resume[] }>("/resumes");
  },
  deleteResume(id: string) {
    return request<{ deleted: boolean }>(`/resumes/${id}`, {
      method: "DELETE",
    });
  },

  // Outreach
  stats() {
    return request<{
      stats: {
        resumes: number;
        totalJobs: number;
        sent: number;
        failed: number;
        drafts: number;
      };
    }>("/outreach/stats");
  },
  generate(input: GenerateEmailRequest) {
    return request<{ job: OutreachJob; email: GeneratedEmail }>(
      "/outreach/generate",
      { method: "POST", body: input },
    );
  },
  regenerate(jobId: string, input: RegenerateEmailRequest) {
    return request<{ email: GeneratedEmail }>(
      `/outreach/jobs/${jobId}/regenerate`,
      { method: "POST", body: input },
    );
  },
  updateEmail(emailId: string, input: UpdateEmailRequest) {
    return request<{ email: GeneratedEmail }>(`/outreach/emails/${emailId}`, {
      method: "PATCH",
      body: input,
    });
  },
  sendEmail(emailId: string, input: { subject?: string; body?: string }) {
    return request<{ history: OutreachHistoryItem }>(
      `/outreach/emails/${emailId}/send`,
      { method: "POST", body: input },
    );
  },
  listJobs() {
    return request<{ jobs: OutreachJob[] }>("/outreach/jobs");
  },
  history(page = 1, pageSize = 20) {
    return request<{
      items: OutreachHistoryItem[];
      total: number;
      page: number;
      pageSize: number;
    }>(`/outreach/history?page=${page}&pageSize=${pageSize}`);
  },

  // Google / Gmail
  googleStatus() {
    return request<{ connected: boolean; email: string | null; configured: boolean }>(
      "/google/status",
    );
  },
  googleConnectUrl() {
    return request<{ url: string }>("/google/url");
  },
  googleDisconnect() {
    return request<{ user: User }>("/google/disconnect", { method: "POST" });
  },
};
