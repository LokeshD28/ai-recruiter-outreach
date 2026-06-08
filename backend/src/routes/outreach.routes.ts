import { Router } from "express";
import * as outreachController from "../controllers/outreach.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";
import {
  generateEmailSchema,
  idParamSchema,
  paginationSchema,
  regenerateEmailSchema,
  sendEmailSchema,
  updateEmailSchema,
} from "../validators/schemas";

const router = Router();

router.use(requireAuth);

// Dashboard + listings
router.get("/stats", asyncHandler(outreachController.stats));
router.get(
  "/history",
  validate(paginationSchema, "query"),
  asyncHandler(outreachController.history),
);
router.get("/jobs", asyncHandler(outreachController.listJobs));
router.get(
  "/jobs/:id",
  validate(idParamSchema, "params"),
  asyncHandler(outreachController.getJob),
);

// Generation
router.post(
  "/generate",
  validate(generateEmailSchema),
  asyncHandler(outreachController.generate),
);
router.post(
  "/jobs/:id/regenerate",
  validate(idParamSchema, "params"),
  validate(regenerateEmailSchema),
  asyncHandler(outreachController.regenerate),
);

// Email editing + sending (operate on a generated email id)
router.patch(
  "/emails/:id",
  validate(idParamSchema, "params"),
  validate(updateEmailSchema),
  asyncHandler(outreachController.updateEmail),
);
router.post(
  "/emails/:id/send",
  validate(idParamSchema, "params"),
  validate(sendEmailSchema),
  asyncHandler(outreachController.sendEmail),
);

export default router;
