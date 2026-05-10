import { Router } from "express";
import * as dealerController from "../controllers/dealer.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(dealerController.list));
router.post("/", asyncHandler(dealerController.create));

export default router;
