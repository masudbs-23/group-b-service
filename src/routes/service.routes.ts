import { Router } from "express";
import * as serviceContractController from "../controllers/serviceContract.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/contracts", asyncHandler(serviceContractController.create));
router.get(
  "/leads/:leadId/contracts",
  asyncHandler(serviceContractController.listByLead)
);
router.patch(
  "/contracts/:id/delivery",
  asyncHandler(serviceContractController.patchDelivery)
);

export default router;
