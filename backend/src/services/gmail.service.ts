import { google } from "googleapis";
import { env } from "../config/env";
import { AppError, BadRequestError } from "../utils/errors";

// Inferred from the googleapis OAuth2 constructor so we don't depend on the
// google-auth-library types being hoisted to the top-level node_modules.
type OAuth2Client = InstanceType<typeof google.auth.OAuth2>;

// Scopes: send mail on the user's behalf + read their email address for display.
const SCOPES = [
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/userinfo.email",
];

function ensureConfigured(): void {
  if (!env.googleConfigured) {
    throw new AppError(
      "Gmail integration is not configured on the server (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).",
      503,
      "GMAIL_NOT_CONFIGURED",
    );
  }
}

export function createOAuthClient(): OAuth2Client {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI,
  );
}

/** Build the Google consent URL. `state` carries the app userId through the flow. */
export function getAuthUrl(state: string): string {
  ensureConfigured();
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: "offline", // request a refresh token
    prompt: "consent", // force refresh-token issuance on re-auth
    scope: SCOPES,
    state,
  });
}

export interface GoogleConnection {
  refreshToken: string;
  email: string;
}

/** Exchange the OAuth callback code for tokens and the user's Gmail address. */
export async function exchangeCode(code: string): Promise<GoogleConnection> {
  ensureConfigured();
  const client = createOAuthClient();

  const { tokens } = await client.getToken(code);
  if (!tokens.refresh_token) {
    throw new BadRequestError(
      "Google did not return a refresh token. Remove the app from your Google account permissions and try connecting again.",
    );
  }
  client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: "v2", auth: client });
  const { data } = await oauth2.userinfo.get();

  if (!data.email) {
    throw new BadRequestError("Could not read your Google email address.");
  }

  return { refreshToken: tokens.refresh_token, email: data.email };
}

export interface SendEmailParams {
  refreshToken: string;
  fromEmail: string;
  fromName: string;
  toEmail: string;
  subject: string;
  body: string;
}

/**
 * Sends an email through the Gmail API using the user's stored refresh token.
 * Returns the Gmail message id on success.
 */
export async function sendGmail(params: SendEmailParams): Promise<string> {
  ensureConfigured();

  const client = createOAuthClient();
  client.setCredentials({ refresh_token: params.refreshToken });
  const gmail = google.gmail({ version: "v1", auth: client });

  const raw = buildRawMessage(params);

  try {
    const { data } = await gmail.users.messages.send({
      userId: "me",
      requestBody: { raw },
    });
    if (!data.id) {
      throw new AppError("Gmail did not return a message id", 502, "GMAIL_SEND_FAILED");
    }
    return data.id;
  } catch (err) {
    if (err instanceof AppError) throw err;
    const message = err instanceof Error ? err.message : "Unknown Gmail error";
    throw new AppError(
      `Failed to send email via Gmail: ${message}`,
      502,
      "GMAIL_SEND_FAILED",
    );
  }
}

/** Build an RFC 2822 message and base64url-encode it for the Gmail API. */
function buildRawMessage(params: SendEmailParams): string {
  const fromName = sanitizeHeader(params.fromName);
  const subject = sanitizeHeader(params.subject);
  // Plain-text body; CRLF line endings as required by RFC 2822.
  const bodyText = params.body.replace(/\r?\n/g, "\r\n");

  const headers = [
    `From: ${encodeDisplayName(fromName)} <${params.fromEmail}>`,
    `To: <${params.toEmail}>`,
    `Subject: ${encodeMimeWord(subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
  ].join("\r\n");

  const message = `${headers}\r\n\r\n${bodyText}`;

  return Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function sanitizeHeader(value: string): string {
  // Strip CR/LF to prevent header injection.
  return value.replace(/[\r\n]+/g, " ").trim();
}

function encodeDisplayName(name: string): string {
  return /[^\x20-\x7E]/.test(name) ? encodeMimeWord(name) : `"${name}"`;
}

/** Encode non-ASCII header values per RFC 2047. */
function encodeMimeWord(value: string): string {
  if (!/[^\x20-\x7E]/.test(value)) return value;
  const encoded = Buffer.from(value, "utf-8").toString("base64");
  return `=?UTF-8?B?${encoded}?=`;
}
