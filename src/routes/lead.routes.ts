import { Router } from "express";
import * as leadController from "../controllers/lead.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(leadController.list));
router.post("/", asyncHandler(leadController.create));
router.get("/:id", asyncHandler(leadController.getById));
router.patch("/:id/stage", asyncHandler(leadController.updateStage));
router.patch(
  "/:id/vertical-stage",
  asyncHandler(leadController.updateVerticalStage)
);
router.post("/:id/transfer", asyncHandler(leadController.transfer));

export default router;
