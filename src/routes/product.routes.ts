import { Router } from "express";
import * as productController from "../controllers/product.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(productController.list));
router.post("/", asyncHandler(productController.create));
router.get("/:id", asyncHandler(productController.getById));

export default router;
