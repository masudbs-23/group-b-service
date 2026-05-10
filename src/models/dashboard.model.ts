import { pool } from "../config/database";

export interface RevenueByUnitRow {
  business_unit_code: string;
  business_unit_name: string;
  open_pipeline_value: string;
  lead_count: string;
}

export async function getOpenPipelineByBusinessUnit(): Promise<
  RevenueByUnitRow[]
> {
  const { rows } = await pool.query<RevenueByUnitRow>(
    `SELECT bu.code AS business_unit_code,
            bu.name AS business_unit_name,
            COALESCE(SUM(l.estimated_value), 0)::text AS open_pipeline_value,
            COUNT(l.id)::text AS lead_count
     FROM business_units bu
     LEFT JOIN leads l ON l.business_unit_id = bu.id AND l.stage NOT IN ('WON', 'LOST')
     GROUP BY bu.id, bu.code, bu.name
     ORDER BY bu.code`
  );
  return rows;
}

export interface StageBreakdownRow {
  business_unit_code: string;
  stage: string;
  count: string;
}

export async function getLeadStageBreakdown(): Promise<StageBreakdownRow[]> {
  const { rows } = await pool.query<StageBreakdownRow>(
    `SELECT bu.code AS business_unit_code, l.stage::text, COUNT(*)::text AS count
     FROM leads l
     JOIN business_units bu ON bu.id = l.business_unit_id
     GROUP BY bu.code, l.stage
     ORDER BY bu.code, l.stage`
  );
  return rows;
}

export interface PaidRevenueByUnitRow {
  business_unit_code: string;
  paid_revenue: string;
}

export async function getPaidRevenueByBusinessUnit(): Promise<
  PaidRevenueByUnitRow[]
> {
  const { rows } = await pool.query<PaidRevenueByUnitRow>(
    `SELECT bu.code AS business_unit_code,
            COALESCE(SUM(i.total_amount), 0)::text AS paid_revenue
     FROM business_units bu
     LEFT JOIN leads l ON l.business_unit_id = bu.id
     LEFT JOIN invoices i ON i.lead_id = l.id AND i.status = 'PAID'
     GROUP BY bu.id, bu.code
     ORDER BY bu.code`
  );
  return rows;
}

export interface ConversionByUnitRow {
  business_unit_code: string;
  won: string;
  lost: string;
  open: string;
  conversion_rate: string;
}

export async function getConversionComparison(): Promise<
  ConversionByUnitRow[]
> {
  const { rows } = await pool.query<ConversionByUnitRow>(
    `SELECT bu.code AS business_unit_code,
            SUM(CASE WHEN l.stage = 'WON' THEN 1 ELSE 0 END)::text AS won,
            SUM(CASE WHEN l.stage = 'LOST' THEN 1 ELSE 0 END)::text AS lost,
            SUM(CASE WHEN l.stage NOT IN ('WON','LOST') THEN 1 ELSE 0 END)::text AS open,
            CASE WHEN SUM(CASE WHEN l.stage IN ('WON','LOST') THEN 1 ELSE 0 END) = 0 THEN '0'
                 ELSE (SUM(CASE WHEN l.stage = 'WON' THEN 1 ELSE 0 END)::numeric
                       / NULLIF(SUM(CASE WHEN l.stage IN ('WON','LOST') THEN 1 ELSE 0 END),0))::text
            END AS conversion_rate
     FROM business_units bu
     LEFT JOIN leads l ON l.business_unit_id = bu.id
     GROUP BY bu.id, bu.code
     ORDER BY bu.code`
  );
  return rows;
}

export interface SkuMarginRow {
  sku: string;
  name: string;
  margin_per_unit: string;
}

export async function getProductMarginLeaders(
  limit = 20
): Promise<SkuMarginRow[]> {
  const { rows } = await pool.query<SkuMarginRow>(
    `SELECT sku, name, (sale_price - cost_price)::text AS margin_per_unit
     FROM products
     ORDER BY (sale_price - cost_price) DESC
     LIMIT $1`,
    [limit]
  );
  return rows;
}
