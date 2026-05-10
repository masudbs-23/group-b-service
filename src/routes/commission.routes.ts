import { Router } from "express";
import * as commissionController from "../controllers/commission.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(commissionController.list));
router.post("/", asyncHandler(commissionController.create));
router.post("/:id/splits", asyncHandler(commissionController.addSplit));
router.patch("/:id/status", asyncHandler(commissionController.patchStatus));

export default router;
