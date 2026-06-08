import Anthropic from "@anthropic-ai/sdk";
import type { EmailTone } from "shared";
import { env } from "../config/env";
import { AppError } from "../utils/errors";

const anthropic = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export interface GenerateEmailInput {
  candidateName: string;
  resumeText: string;
  jobDescription: string;
  companyName: string;
  recruiterEmail: string;
  tone?: EmailTone;
  additionalNotes?: string;
}

export interface GeneratedEmailResult {
  subject: string;
  body: string;
  model: string;
}

const TONE_GUIDANCE: Record<EmailTone, string> = {
  professional: "polished, respectful, and businesslike",
  enthusiastic: "warm and energetic while staying professional",
  concise: "tight and skimmable — no more than ~120 words in the body",
  warm: "personable and friendly, like writing to a respected peer",
};

// A single tool the model is forced to call, guaranteeing structured output.
const EMAIL_TOOL: Anthropic.Tool = {
  name: "compose_outreach_email",
  description:
    "Return the finished recruiter outreach email split into a subject line and a plain-text body.",
  input_schema: {
    type: "object",
    properties: {
      subject: {
        type: "string",
        description:
          "A specific, compelling subject line under 80 characters. No 'Re:' prefixes.",
      },
      body: {
        type: "string",
        description:
          "The full email body as plain text with real line breaks. Include a greeting and a sign-off using the candidate's name. Do not include the subject line. Do not invent facts not supported by the resume.",
      },
    },
    required: ["subject", "body"],
  },
};

function buildSystemPrompt(tone: EmailTone): string {
  return [
    "You are an expert career coach who writes recruiter outreach emails that get replies.",
    "Write a first-touch cold email from a job candidate to a recruiter about a specific role.",
    "",
    "Hard rules:",
    "- Ground every claim in the candidate's resume. Never fabricate experience, employers, metrics, or credentials.",
    "- Connect the candidate's most relevant, concrete strengths to the specific requirements in the job description.",
    "- Keep it human and direct. No clichés ('I am writing to express my interest'), no buzzword soup, no em-dash padding.",
    "- One clear call to action (a short call or next step).",
    "- Sign off with the candidate's real name.",
    `- Tone: ${TONE_GUIDANCE[tone]}.`,
    "",
    "Always return your answer by calling the compose_outreach_email tool.",
  ].join("\n");
}

function buildUserPrompt(input: GenerateEmailInput): string {
  const notes = input.additionalNotes
    ? `\nAdditional guidance from the candidate (follow if reasonable):\n${input.additionalNotes}\n`
    : "";

  return [
    `Candidate name: ${input.candidateName}`,
    `Target company: ${input.companyName}`,
    `Recruiter email: ${input.recruiterEmail}`,
    notes,
    "=== JOB DESCRIPTION ===",
    input.jobDescription,
    "",
    "=== CANDIDATE RESUME (extracted text) ===",
    input.resumeText,
  ].join("\n");
}

export async function generateOutreachEmail(
  input: GenerateEmailInput,
): Promise<GeneratedEmailResult> {
  const tone: EmailTone = input.tone ?? "professional";

  let response: Anthropic.Message;
  try {
    response = await anthropic.messages.create({
      model: env.CLAUDE_MODEL,
      max_tokens: 1200,
      system: buildSystemPrompt(tone),
      tools: [EMAIL_TOOL],
      tool_choice: { type: "tool", name: EMAIL_TOOL.name },
      messages: [{ role: "user", content: buildUserPrompt(input) }],
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown Anthropic API error";
    throw new AppError(
      `Failed to generate email with Claude: ${message}`,
      502,
      "CLAUDE_API_ERROR",
    );
  }

  const toolUse = response.content.find(
    (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
  );

  if (!toolUse) {
    throw new AppError(
      "Claude did not return a structured email",
      502,
      "CLAUDE_BAD_RESPONSE",
    );
  }

  const result = toolUse.input as { subject?: string; body?: string };
  if (!result.subject || !result.body) {
    throw new AppError(
      "Claude returned an incomplete email",
      502,
      "CLAUDE_BAD_RESPONSE",
    );
  }

  return {
    subject: result.subject.trim(),
    body: result.body.trim(),
    model: response.model,
  };
}
