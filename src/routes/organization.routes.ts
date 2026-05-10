import { Router } from "express";
import * as settingsController from "../controllers/settings.controller";
import { requireRoles } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/settings", asyncHandler(settingsController.get));
router.patch(
  "/settings",
  requireRoles("GROUP_ADMIN"),
  asyncHandler(settingsController.patch)
);

export default router;
