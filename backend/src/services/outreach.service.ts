import { OUTREACH_STATUS } from "shared";
import type {
  GenerateEmailRequest,
  GeneratedEmail,
  OutreachHistoryItem,
  OutreachJob,
  RegenerateEmailRequest,
  UpdateEmailRequest,
} from "shared";
import { prisma } from "../lib/prisma";
import {
  BadRequestError,
  NotFoundError,
} from "../utils/errors";
import { generateOutreachEmail } from "./claude.service";
import { sendGmail } from "./gmail.service";
import {
  serializeGeneratedEmail,
  serializeHistory,
  serializeOutreachJob,
} from "./serializers";

const jobInclude = {
  resume: true,
  generatedEmails: { orderBy: { version: "desc" } as const, take: 1 },
};

/**
 * Creates an outreach job (if needed) and generates the first email with Claude.
 */
export async function generateEmail(
  userId: string,
  input: GenerateEmailRequest,
): Promise<{ job: OutreachJob; email: GeneratedEmail }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found");

  const resume = await prisma.resume.findFirst({
    where: { id: input.resumeId, userId },
  });
  if (!resume) throw new NotFoundError("Resume not found");

  const job = await prisma.outreachJob.create({
    data: {
      userId,
      resumeId: resume.id,
      companyName: input.companyName,
      recruiterEmail: input.recruiterEmail,
      jobDescription: input.jobDescription,
      status: OUTREACH_STATUS.DRAFT,
    },
  });

  const generated = await generateOutreachEmail({
    candidateName: user.name,
    resumeText: resume.extractedText,
    jobDescription: input.jobDescription,
    companyName: input.companyName,
    recruiterEmail: input.recruiterEmail,
    tone: input.tone,
    additionalNotes: input.additionalNotes,
  });

  const email = await prisma.generatedEmail.create({
    data: {
      outreachJobId: job.id,
      subject: generated.subject,
      body: generated.body,
      model: generated.model,
      version: 1,
    },
  });

  await prisma.outreachJob.update({
    where: { id: job.id },
    data: { status: OUTREACH_STATUS.GENERATED },
  });

  const fullJob = await prisma.outreachJob.findUniqueOrThrow({
    where: { id: job.id },
    include: jobInclude,
  });

  return {
    job: serializeOutreachJob(fullJob),
    email: serializeGeneratedEmail(email),
  };
}

/** Generates a fresh version of the email for an existing job. */
export async function regenerateEmail(
  userId: string,
  jobId: string,
  input: RegenerateEmailRequest,
): Promise<GeneratedEmail> {
  const job = await prisma.outreachJob.findFirst({
    where: { id: jobId, userId },
    include: { resume: true, user: true },
  });
  if (!job) throw new NotFoundError("Outreach job not found");

  const generated = await generateOutreachEmail({
    candidateName: job.user.name,
    resumeText: job.resume.extractedText,
    jobDescription: job.jobDescription,
    companyName: job.companyName,
    recruiterEmail: job.recruiterEmail,
    tone: input.tone,
    additionalNotes: input.additionalNotes,
  });

  const latest = await prisma.generatedEmail.findFirst({
    where: { outreachJobId: job.id },
    orderBy: { version: "desc" },
  });
  const nextVersion = (latest?.version ?? 0) + 1;

  const email = await prisma.generatedEmail.create({
    data: {
      outreachJobId: job.id,
      subject: generated.subject,
      body: generated.body,
      model: generated.model,
      version: nextVersion,
    },
  });

  await prisma.outreachJob.update({
    where: { id: job.id },
    data: { status: OUTREACH_STATUS.GENERATED },
  });

  return serializeGeneratedEmail(email);
}

/** Persists user edits to a specific generated email. */
export async function updateEmail(
  userId: string,
  emailId: string,
  input: UpdateEmailRequest,
): Promise<GeneratedEmail> {
  const email = await prisma.generatedEmail.findFirst({
    where: { id: emailId, outreachJob: { userId } },
  });
  if (!email) throw new NotFoundError("Generated email not found");
  if (email.isSent) {
    throw new BadRequestError("This email has already been sent and cannot be edited");
  }

  const updated = await prisma.generatedEmail.update({
    where: { id: email.id },
    data: { subject: input.subject, body: input.body },
  });
  return serializeGeneratedEmail(updated);
}

/**
 * Sends a generated email through the user's connected Gmail account, logging
 * the attempt (success or failure) to the immutable history table.
 */
export async function sendEmail(
  userId: string,
  emailId: string,
  overrides: { subject?: string; body?: string },
): Promise<OutreachHistoryItem> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found");
  if (!user.googleRefreshToken || !user.googleEmail) {
    throw new BadRequestError(
      "Connect your Gmail account before sending outreach emails.",
    );
  }

  const email = await prisma.generatedEmail.findFirst({
    where: { id: emailId, outreachJob: { userId } },
    include: { outreachJob: true },
  });
  if (!email) throw new NotFoundError("Generated email not found");

  // Persist any last-minute edits sent from the preview screen.
  const subject = overrides.subject?.trim() || email.subject;
  const body = overrides.body?.trim() || email.body;
  if (subject !== email.subject || body !== email.body) {
    await prisma.generatedEmail.update({
      where: { id: email.id },
      data: { subject, body },
    });
  }

  const job = email.outreachJob;

  try {
    const gmailMessageId = await sendGmail({
      refreshToken: user.googleRefreshToken,
      fromEmail: user.googleEmail,
      fromName: user.name,
      toEmail: job.recruiterEmail,
      subject,
      body,
    });

    const [history] = await prisma.$transaction([
      prisma.outreachHistory.create({
        data: {
          userId,
          outreachJobId: job.id,
          generatedEmailId: email.id,
          companyName: job.companyName,
          recruiterEmail: job.recruiterEmail,
          subject,
          body,
          status: "SENT",
          gmailMessageId,
          sentAt: new Date(),
        },
      }),
      prisma.generatedEmail.update({
        where: { id: email.id },
        data: { isSent: true },
      }),
      prisma.outreachJob.update({
        where: { id: job.id },
        data: { status: OUTREACH_STATUS.SENT },
      }),
    ]);

    return serializeHistory(history);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown send error";

    const history = await prisma.outreachHistory.create({
      data: {
        userId,
        outreachJobId: job.id,
        generatedEmailId: email.id,
        companyName: job.companyName,
        recruiterEmail: job.recruiterEmail,
        subject,
        body,
        status: "FAILED",
        errorMessage: message,
      },
    });
    await prisma.outreachJob.update({
      where: { id: job.id },
      data: { status: OUTREACH_STATUS.FAILED },
    });

    // Surface the failure to the caller while preserving the logged record.
    throw new BadRequestError(`Email send failed: ${message}`, {
      historyId: history.id,
    });
  }
}

export async function listOutreachJobs(
  userId: string,
): Promise<OutreachJob[]> {
  const jobs = await prisma.outreachJob.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: jobInclude,
  });
  return jobs.map(serializeOutreachJob);
}

export async function getOutreachJob(
  userId: string,
  jobId: string,
): Promise<OutreachJob> {
  const job = await prisma.outreachJob.findFirst({
    where: { id: jobId, userId },
    include: {
      resume: true,
      generatedEmails: { orderBy: { version: "desc" } },
    },
  });
  if (!job) throw new NotFoundError("Outreach job not found");
  return serializeOutreachJob(job);
}

export interface HistoryPage {
  items: OutreachHistoryItem[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listHistory(
  userId: string,
  page: number,
  pageSize: number,
): Promise<HistoryPage> {
  const [items, total] = await prisma.$transaction([
    prisma.outreachHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.outreachHistory.count({ where: { userId } }),
  ]);

  return {
    items: items.map(serializeHistory),
    total,
    page,
    pageSize,
  };
}

export async function getDashboardStats(userId: string) {
  const [resumes, totalJobs, sent, failed, drafts] = await prisma.$transaction([
    prisma.resume.count({ where: { userId } }),
    prisma.outreachJob.count({ where: { userId } }),
    prisma.outreachHistory.count({ where: { userId, status: "SENT" } }),
    prisma.outreachHistory.count({ where: { userId, status: "FAILED" } }),
    prisma.outreachJob.count({
      where: { userId, status: { in: ["DRAFT", "GENERATED"] } },
    }),
  ]);

  return { resumes, totalJobs, sent, failed, drafts };
}
