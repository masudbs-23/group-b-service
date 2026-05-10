import { Router } from "express";
import * as approvalController from "../controllers/approval.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/", asyncHandler(approvalController.create));
router.get("/pending", asyncHandler(approvalController.listPending));
router.post("/:id/decide", asyncHandler(approvalController.decide));

export default router;
