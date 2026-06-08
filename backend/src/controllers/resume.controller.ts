import type { Request, Response } from "express";
import * as resumeService from "../services/resume.service";
import { BadRequestError } from "../utils/errors";
import { sendSuccess } from "../utils/apiResponse";

export async function upload(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new BadRequestError("No PDF file was uploaded (field name: 'resume')");
  }
  const resume = await resumeService.createResumeFromUpload(
    req.user!.id,
    req.file,
  );
  sendSuccess(res, { resume }, 201);
}

export async function list(req: Request, res: Response): Promise<void> {
  const resumes = await resumeService.listResumes(req.user!.id);
  sendSuccess(res, { resumes });
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const resume = await resumeService.getResume(req.user!.id, req.params.id);
  sendSuccess(res, { resume });
}

export async function remove(req: Request, res: Response): Promise<void> {
  await resumeService.deleteResume(req.user!.id, req.params.id);
  sendSuccess(res, { deleted: true });
}
