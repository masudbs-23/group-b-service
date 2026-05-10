import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware";
import approvalRoutes from "./approval.routes";
import authRoutes from "./auth.routes";
import automationRoutes from "./automation.routes";
import businessUnitRoutes from "./businessUnit.routes";
import commissionRoutes from "./commission.routes";
import customerRoutes from "./customer.routes";
import dashboardRoutes from "./dashboard.routes";
import dealerRoutes from "./dealer.routes";
import educationRoutes from "./education.routes";
import financeRoutes from "./finance.routes";
import healthRoutes from "./health.routes";
import insightsRoutes from "./insights.routes";
import interactionsRoutes from "./interactions.routes";
import inventoryRoutes from "./inventory.routes";
import leadRoutes from "./lead.routes";
import notificationRoutes from "./notification.routes";
import orderRoutes from "./order.routes";
import organizationRoutes from "./organization.routes";
import performanceRoutes from "./performance.routes";
import pipelineStageRoutes from "./pipelineStage.routes";
import productRoutes from "./product.routes";
import salesTargetRoutes from "./salesTarget.routes";
import serviceRoutes from "./service.routes";
import userRoutes from "./user.routes";

const router = Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);

router.use(requireAuth);

router.use("/business-units", businessUnitRoutes);
router.use("/pipeline-stages", pipelineStageRoutes);
router.use("/education", educationRoutes);
router.use("/service", serviceRoutes);
router.use("/finance", financeRoutes);
router.use("/products", productRoutes);
router.use("/inventory", inventoryRoutes);
router.use("/orders", orderRoutes);
router.use("/dealers", dealerRoutes);
router.use("/commissions", commissionRoutes);
router.use("/approvals", approvalRoutes);
router.use("/notifications", notificationRoutes);
router.use("/organization", organizationRoutes);
router.use("/performance", performanceRoutes);
router.use("/insights", insightsRoutes);
router.use("/automation", automationRoutes);
router.use("/interactions", interactionsRoutes);
router.use("/users", userRoutes);
router.use("/customers", customerRoutes);
router.use("/leads", leadRoutes);
router.use("/targets", salesTargetRoutes);
router.use("/dashboard", dashboardRoutes);

export default router;
