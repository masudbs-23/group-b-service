import { Router } from "express";
import * as salesTargetController from "../controllers/salesTarget.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/", asyncHandler(salesTargetController.create));
router.patch("/:id/status", asyncHandler(salesTargetController.updateStatus));
router.patch("/:id/resubmit", asyncHandler(salesTargetController.resubmit));
router.get(
  "/user/:userId",
  asyncHandler(salesTargetController.listForUser)
);

export default router;
