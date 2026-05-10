import { Router } from "express";
import * as userController from "../controllers/user.controller";
import { requireRoles } from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get("/", asyncHandler(userController.list));
router.post(
  "/",
  requireRoles(
    "GROUP_ADMIN",
    "BUSINESS_UNIT_HEAD",
    "TEAM_MANAGER"
  ),
  asyncHandler(userController.create)
);
router.get("/:id", asyncHandler(userController.getById));

export default router;
