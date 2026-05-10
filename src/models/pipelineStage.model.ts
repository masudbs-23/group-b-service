import { pool } from "../config/database";

export interface PipelineStageRow {
  id: string;
  business_unit_id: string;
  stage_key: string;
  label: string;
  sort_order: number;
  is_won: boolean;
  is_lost: boolean;
}

export async function listStagesForBusinessUnit(
  businessUnitId: string
): Promise<PipelineStageRow[]> {
  const { rows } = await pool.query<PipelineStageRow>(
    `SELECT id, business_unit_id, stage_key, label, sort_order, is_won, is_lost
     FROM pipeline_stages WHERE business_unit_id = $1 ORDER BY sort_order`,
    [businessUnitId]
  );
  return rows;
}

export async function findStageByKeys(
  businessUnitId: string,
  stageKey: string
): Promise<PipelineStageRow | null> {
  const { rows } = await pool.query<PipelineStageRow>(
    `SELECT id, business_unit_id, stage_key, label, sort_order, is_won, is_lost
     FROM pipeline_stages WHERE business_unit_id = $1 AND stage_key = $2`,
    [businessUnitId, stageKey]
  );
  return rows[0] ?? null;
}

export async function getFirstStageForBusinessUnit(
  businessUnitId: string
): Promise<PipelineStageRow | null> {
  const { rows } = await pool.query<PipelineStageRow>(
    `SELECT id, business_unit_id, stage_key, label, sort_order, is_won, is_lost
     FROM pipeline_stages WHERE business_unit_id = $1 ORDER BY sort_order ASC LIMIT 1`,
    [businessUnitId]
  );
  return rows[0] ?? null;
}
