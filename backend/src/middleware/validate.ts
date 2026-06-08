import type { NextFunction, Request, Response } from "express";
import type { ZodSchema } from "zod";
import { ValidationError } from "../utils/errors";

type RequestPart = "body" | "params" | "query";

/**
 * Returns middleware that validates a part of the request against a zod schema
 * and replaces it with the parsed (and coerced) value.
 */
export function validate(schema: ZodSchema, part: RequestPart = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      throw new ValidationError(
        "Request validation failed",
        result.error.flatten(),
      );
    }
    // Reassign so downstream handlers get typed, coerced values.
    (req[part] as unknown) = result.data;
    next();
  };
}
