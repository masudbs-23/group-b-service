import { Router } from "express";
import * as orderController from "../controllers/order.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/", asyncHandler(orderController.create));
router.get("/:id", asyncHandler(orderController.getById));
router.patch("/:id/status", asyncHandler(orderController.patchStatus));

export default router;
