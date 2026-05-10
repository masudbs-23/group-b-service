import { Router } from "express";
import * as dashboardController from "../controllers/dashboard.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/summary", asyncHandler(dashboardController.summary));

export default router;
