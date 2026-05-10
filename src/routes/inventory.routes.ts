import { Router } from "express";
import * as inventoryController from "../controllers/inventory.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/movements", asyncHandler(inventoryController.postMovement));
router.get(
  "/products/:productId/movements",
  asyncHandler(inventoryController.listMovements)
);

export default router;
