import { Router } from "express";
import * as resumeController from "../controllers/resume.controller";
import { requireAuth } from "../middleware/auth";
import { uploadResume } from "../middleware/upload";
import { validate } from "../middleware/validate";
import { asyncHandler } from "../utils/asyncHandler";
import { idParamSchema } from "../validators/schemas";

const router = Router();

router.use(requireAuth);

router.post("/", uploadResume, asyncHandler(resumeController.upload));
router.get("/", asyncHandler(resumeController.list));
router.get(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(resumeController.getOne),
);
router.delete(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(resumeController.remove),
);

export default router;
