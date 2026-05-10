import { Router } from "express";
import * as insightsController from "../controllers/insights.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/products/low-stock", asyncHandler(insightsController.lowStock));
router.get("/products/fast-moving", asyncHandler(insightsController.fastMoving));
router.get("/products/margins", asyncHandler(insightsController.margins));
router.get(
  "/education/counselor-conversion",
  asyncHandler(insightsController.counselorConversion)
);

export default router;
