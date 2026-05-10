import { Router } from "express";
import * as automationController from "../controllers/automation.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post(
  "/leads/auto-assign",
  asyncHandler(automationController.assignUnassignedLeads)
);
router.get(
  "/leads/:leadId/next-action",
  asyncHandler(automationController.nextBestAction)
);

export default router;
