import type { Request, Response } from "express";
import * as outreachService from "../services/outreach.service";
import { sendSuccess } from "../utils/apiResponse";

export async function generate(req: Request, res: Response): Promise<void> {
  const result = await outreachService.generateEmail(req.user!.id, req.body);
  sendSuccess(res, result, 201);
}

export async function regenerate(req: Request, res: Response): Promise<void> {
  const email = await outreachService.regenerateEmail(
    req.user!.id,
    req.params.id,
    req.body,
  );
  sendSuccess(res, { email }, 201);
}

export async function updateEmail(req: Request, res: Response): Promise<void> {
  const email = await outreachService.updateEmail(
    req.user!.id,
    req.params.id,
    req.body,
  );
  sendSuccess(res, { email });
}

export async function sendEmail(req: Request, res: Response): Promise<void> {
  const history = await outreachService.sendEmail(
    req.user!.id,
    req.params.id,
    req.body,
  );
  sendSuccess(res, { history }, 201);
}

export async function listJobs(req: Request, res: Response): Promise<void> {
  const jobs = await outreachService.listOutreachJobs(req.user!.id);
  sendSuccess(res, { jobs });
}

export async function getJob(req: Request, res: Response): Promise<void> {
  const job = await outreachService.getOutreachJob(req.user!.id, req.params.id);
  sendSuccess(res, { job });
}

export async function history(req: Request, res: Response): Promise<void> {
  const { page, pageSize } = req.query as unknown as {
    page: number;
    pageSize: number;
  };
  const result = await outreachService.listHistory(
    req.user!.id,
    page,
    pageSize,
  );
  sendSuccess(res, result);
}

export async function stats(req: Request, res: Response): Promise<void> {
  const data = await outreachService.getDashboardStats(req.user!.id);
  sendSuccess(res, { stats: data });
}
