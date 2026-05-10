import { Router } from "express";
import * as pipelineStageController from "../controllers/pipelineStage.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(pipelineStageController.list));

export default router;
