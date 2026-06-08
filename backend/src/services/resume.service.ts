import fs from "fs/promises";
import type { Resume } from "shared";
import { prisma } from "../lib/prisma";
import { NotFoundError } from "../utils/errors";
import { extractTextFromPdf } from "./pdf.service";
import { serializeResume } from "./serializers";

export async function createResumeFromUpload(
  userId: string,
  file: Express.Multer.File,
): Promise<Resume> {
  let extractedText: string;
  try {
    extractedText = await extractTextFromPdf(file.path);
  } catch (err) {
    // Don't leave an orphaned file if extraction fails.
    await fs.unlink(file.path).catch(() => undefined);
    throw err;
  }

  const resume = await prisma.resume.create({
    data: {
      userId,
      fileName: file.originalname,
      storedName: file.filename,
      filePath: file.path,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      extractedText,
    },
  });

  return serializeResume(resume, { includeText: true });
}

export async function listResumes(userId: string): Promise<Resume[]> {
  const resumes = await prisma.resume.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return resumes.map((r) => serializeResume(r));
}

export async function getResume(
  userId: string,
  resumeId: string,
): Promise<Resume> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!resume) throw new NotFoundError("Resume not found");
  return serializeResume(resume, { includeText: true });
}

export async function deleteResume(
  userId: string,
  resumeId: string,
): Promise<void> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!resume) throw new NotFoundError("Resume not found");

  await prisma.resume.delete({ where: { id: resume.id } });
  await fs.unlink(resume.filePath).catch(() => undefined);
}
