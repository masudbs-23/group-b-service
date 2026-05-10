import { Router } from "express";
import * as interactionController from "../controllers/customerInteraction.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/", asyncHandler(interactionController.create));

export default router;
