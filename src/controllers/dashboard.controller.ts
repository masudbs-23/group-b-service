import type { Request, Response } from "express";
import * as dashboardModel from "../models/dashboard.model";
import * as leadModel from "../models/lead.model";

export async function summary(_req: Request, res: Response): Promise<void> {
  const [
    pipeline,
    stages,
    paidRevenue,
    conversion,
    margins,
    counselors,
  ] = await Promise.all([
    dashboardModel.getOpenPipelineByBusinessUnit(),
    dashboardModel.getLeadStageBreakdown(),
    dashboardModel.getPaidRevenueByBusinessUnit(),
    dashboardModel.getConversionComparison(),
    dashboardModel.getProductMarginLeaders(15),
    leadModel.counselorConversionStats(),
  ]);

  res.json({
    data: {
      open_pipeline_by_unit: pipeline,
      lead_stage_breakdown: stages,
      paid_revenue_by_unit: paidRevenue,
      conversion_comparison: conversion,
      product_margin_leaders: margins,
      counselor_conversion: counselors,
    },
  });
}
