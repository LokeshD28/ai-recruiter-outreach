import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "../config/env";
import { AppError } from "../utils/errors";
import { sendError } from "../utils/apiResponse";

/** 404 handler for unmatched routes. */
export function notFoundHandler(req: Request, res: Response): void {
  sendError(
    res,
    `Route not found: ${req.method} ${req.originalUrl}`,
    404,
    "NOT_FOUND",
  );
}

/** Central error translator. Must be registered last. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  // Known application errors.
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode, err.code, err.details);
    return;
  }

  // Validation errors from zod.
  if (err instanceof ZodError) {
    sendError(res, "Validation failed", 422, "VALIDATION_ERROR", err.flatten());
    return;
  }

  // Prisma known request errors (unique constraint, missing record, etc.).
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      sendError(res, "A record with that value already exists", 409, "CONFLICT");
      return;
    }
    if (err.code === "P2025") {
      sendError(res, "Record not found", 404, "NOT_FOUND");
      return;
    }
    sendError(res, "Database request error", 400, "DB_ERROR", { code: err.code });
    return;
  }

  // Fallback.
  // eslint-disable-next-line no-console
  console.error("Unhandled error:", err);
  const message =
    err instanceof Error ? err.message : "An unexpected error occurred";
  sendError(
    res,
    env.isProduction ? "Internal server error" : message,
    500,
    "INTERNAL_ERROR",
  );
}
