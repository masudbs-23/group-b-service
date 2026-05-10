import { Router } from "express";
import * as customer360Controller from "../controllers/customer360.controller";
import * as customerController from "../controllers/customer.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(customerController.list));
router.post("/", asyncHandler(customerController.create));
router.get("/:id/360", asyncHandler(customer360Controller.get360));
router.get("/:id", asyncHandler(customerController.getById));

export default router;
