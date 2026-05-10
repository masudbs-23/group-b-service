import { Router } from "express";
import * as financeController from "../controllers/finance.controller";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/invoices", asyncHandler(financeController.createInvoice));
router.get("/invoices", asyncHandler(financeController.listInvoices));
router.post(
  "/invoices/:invoiceId/payments",
  asyncHandler(financeController.createPayment)
);
router.get(
  "/invoices/:invoiceId/payments",
  asyncHandler(financeController.listPayments)
);
router.post("/refunds", asyncHandler(financeController.createRefund));
router.get("/refunds", asyncHandler(financeController.listRefunds));
router.patch(
  "/refunds/:id/status",
  asyncHandler(financeController.patchRefundStatus)
);

export default router;
