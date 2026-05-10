import { Router } from "express";
import * as studentDocumentController from "../controllers/studentDocument.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.get(
  "/leads/:leadId/documents",
  asyncHandler(studentDocumentController.list)
);
router.post(
  "/leads/:leadId/documents",
  asyncHandler(studentDocumentController.create)
);
router.patch(
  "/documents/:id",
  asyncHandler(studentDocumentController.patch)
);

export default router;
