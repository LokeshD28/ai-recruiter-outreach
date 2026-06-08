import type { Response } from "express";

export function sendSuccess<T>(res: Response, data: T, status = 200): void {
  res.status(status).json({ success: true, data });
}

export function sendError(
  res: Response,
  message: string,
  status = 500,
  code = "INTERNAL_ERROR",
  details?: unknown,
): void {
  res.status(status).json({
    success: false,
    error: { message, code, ...(details ? { details } : {}) },
  });
}
