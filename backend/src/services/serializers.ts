import type {
  GeneratedEmail as PrismaGeneratedEmail,
  OutreachHistory as PrismaHistory,
  OutreachJob as PrismaOutreachJob,
  Resume as PrismaResume,
  User as PrismaUser,
} from "@prisma/client";
import type {
  GeneratedEmail,
  OutreachHistoryItem,
  OutreachJob,
  Resume,
  User,
} from "shared";

export function serializeUser(user: PrismaUser): User {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    googleConnected: Boolean(user.googleRefreshToken),
    googleEmail: user.googleEmail,
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeResume(
  resume: PrismaResume,
  { includeText = false }: { includeText?: boolean } = {},
): Resume {
  return {
    id: resume.id,
    userId: resume.userId,
    fileName: resume.fileName,
    sizeBytes: resume.sizeBytes,
    textPreview: resume.extractedText.slice(0, 280),
    ...(includeText ? { extractedText: resume.extractedText } : {}),
    createdAt: resume.createdAt.toISOString(),
  };
}

export function serializeGeneratedEmail(
  email: PrismaGeneratedEmail,
): GeneratedEmail {
  return {
    id: email.id,
    outreachJobId: email.outreachJobId,
    subject: email.subject,
    body: email.body,
    model: email.model,
    version: email.version,
    isSent: email.isSent,
    createdAt: email.createdAt.toISOString(),
  };
}

type OutreachJobWithRelations = PrismaOutreachJob & {
  resume?: PrismaResume | null;
  generatedEmails?: PrismaGeneratedEmail[];
};

export function serializeOutreachJob(
  job: OutreachJobWithRelations,
): OutreachJob {
  const latest = job.generatedEmails?.[0];
  return {
    id: job.id,
    userId: job.userId,
    resumeId: job.resumeId,
    companyName: job.companyName,
    recruiterEmail: job.recruiterEmail,
    jobDescription: job.jobDescription,
    status: job.status,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
    resume: job.resume ? serializeResume(job.resume) : undefined,
    latestEmail: latest ? serializeGeneratedEmail(latest) : null,
  };
}

export function serializeHistory(item: PrismaHistory): OutreachHistoryItem {
  return {
    id: item.id,
    outreachJobId: item.outreachJobId,
    companyName: item.companyName,
    recruiterEmail: item.recruiterEmail,
    subject: item.subject,
    body: item.body,
    status: item.status,
    gmailMessageId: item.gmailMessageId,
    errorMessage: item.errorMessage,
    sentAt: item.sentAt ? item.sentAt.toISOString() : null,
    createdAt: item.createdAt.toISOString(),
  };
}
