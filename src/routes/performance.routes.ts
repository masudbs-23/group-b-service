import { Router } from "express";
import * as performanceController from "../controllers/performance.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/progress", asyncHandler(performanceController.postProgress));
router.post("/evaluate", asyncHandler(performanceController.postEvaluate));
router.get(
  "/reviews/:userId",
  asyncHandler(performanceController.listReviews)
);
router.post("/hr-cases", asyncHandler(performanceController.postHrCase));
router.get("/hr-cases", asyncHandler(performanceController.listHrCases));
router.patch(
  "/hr-cases/:id",
  asyncHandler(performanceController.patchHrCase)
);

export default router;
