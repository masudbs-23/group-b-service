import { Router } from "express";
import * as notificationController from "../controllers/notification.controller";
import { requireRoles } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(notificationController.listMine));
router.post(
  "/",
  requireRoles(
    "GROUP_ADMIN",
    "BUSINESS_UNIT_HEAD",
    "TEAM_MANAGER"
  ),
  asyncHandler(notificationController.create)
);
router.post("/:id/read", asyncHandler(notificationController.markRead));

export default router;
