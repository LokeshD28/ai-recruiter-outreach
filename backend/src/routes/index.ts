import { Router } from "express";
import authRoutes from "./auth.routes";
import resumeRoutes from "./resume.routes";
import outreachRoutes from "./outreach.routes";
import googleRoutes from "./google.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, data: { status: "ok", timestamp: new Date().toISOString() } });
});

router.use("/auth", authRoutes);
router.use("/resumes", resumeRoutes);
router.use("/outreach", outreachRoutes);
router.use("/google", googleRoutes);

export default router;
