import { Router } from "express";
import * as googleController from "../controllers/google.controller";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();

// Public callback hit by Google's redirect (auth carried in signed `state`).
router.get("/callback", asyncHandler(googleController.callback));

// Authenticated management endpoints.
router.get("/url", requireAuth, asyncHandler(googleController.getConnectUrl));
router.get("/status", requireAuth, asyncHandler(googleController.status));
router.post(
  "/disconnect",
  requireAuth,
  asyncHandler(googleController.disconnect),
);

export default router;
