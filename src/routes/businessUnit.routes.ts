import { Router } from "express";
import * as businessUnitController from "../controllers/businessUnit.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(businessUnitController.list));

export default router;
