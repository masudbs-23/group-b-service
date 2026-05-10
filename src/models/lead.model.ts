import type { PoolClient } from "pg";
import { pool, withTransaction } from "../config/database";
import type { LeadRow, LeadStage } from "../types/domain";
import * as pipelineStageModel from "./pipelineStage.model";
import type { PipelineStageRow } from "./pipelineStage.model";

export function mapVerticalToAggregateStage(ps: PipelineStageRow): LeadStage {
  if (ps.is_won) return "WON";
  if (ps.is_lost) return "LOST";
  if (ps.sort_order <= 20) return "NEW";
  if (ps.sort_order <= 45) return "QUALIFIED";
  return "IN_PROGRESS";
}

export interface CreateLeadInput {
  business_unit_id: string;
  customer_id?: string | null;
  assigned_user_id?: string | null;
  title: string;
  stage?: LeadStage;
  vertical_stage?: string | null;
  estimated_value?: number | null;
  intake_term?: string | null;
  country?: string | null;
  program?: string | null;
  university?: string | null;
  drop_off_reason?: string | null;
  metadata?: Record<string, unknown>;
  transferred_from_lead_id?: string | null;
}

export interface ListLeadsFilter {
  business_unit_id?: string;
  stage?: LeadStage;
  vertical_stage?: string;
  intake_term?: string;
  assigned_user_id?: string;
  limit?: number;
}

const leadSelect = `SELECT id, business_unit_id, customer_id, assigned_user_id, title, stage,
  estimated_value::text, intake_term, country, program, university, drop_off_reason,
  vertical_stage, transferred_from_lead_id,
  metadata, created_at, updated_at FROM leads`;

async function resolveVerticalAndAggregate(
  businessUnitId: string,
  verticalKey?: string | null
): Promise<{ vertical: string; aggregate: LeadStage }> {
  let vKey = verticalKey?.trim() || undefined;
  if (!vKey) {
    const first = await pipelineStageModel.getFirstStageForBusinessUnit(
      businessUnitId
    );
    vKey = first?.stage_key;
  }
  if (!vKey) {
    throw new Error("No pipeline stages configured for business unit");
  }
  const ps = await pipelineStageModel.findStageByKeys(businessUnitId, vKey);
  if (!ps) {
    throw new Error(`Invalid vertical_stage "${vKey}" for business unit`);
  }
  return { vertical: vKey, aggregate: mapVerticalToAggregateStage(ps) };
}

export async function createLead(input: CreateLeadInput): Promise<LeadRow> {
  const { vertical, aggregate } = await resolveVerticalAndAggregate(
    input.business_unit_id,
    input.vertical_stage
  );
  const stage = input.stage ?? aggregate;

  const { rows } = await pool.query<LeadRow>(
    `INSERT INTO leads (
       business_unit_id, customer_id, assigned_user_id, title, stage,
       vertical_stage, estimated_value, intake_term, country, program, university,
       drop_off_reason, metadata, transferred_from_lead_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13::jsonb, '{}'::jsonb), $14)
     RETURNING id, business_unit_id, customer_id, assigned_user_id, title, stage,
       estimated_value::text, intake_term, country, program, university, drop_off_reason,
       vertical_stage, transferred_from_lead_id,
       metadata, created_at, updated_at`,
    [
      input.business_unit_id,
      input.customer_id ?? null,
      input.assigned_user_id ?? null,
      input.title,
      stage,
      vertical,
      input.estimated_value ?? null,
      input.intake_term ?? null,
      input.country ?? null,
      input.program ?? null,
      input.university ?? null,
      input.drop_off_reason ?? null,
      input.metadata ?? {},
      input.transferred_from_lead_id ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create lead");
  return normalizeLeadRow(row);
}

export async function updateLeadStage(
  id: string,
  stage: LeadStage,
  drop_off_reason?: string | null
): Promise<LeadRow | null> {
  const { rows } = await pool.query<LeadRow>(
    `UPDATE leads
     SET stage = $2,
         drop_off_reason = COALESCE($3, drop_off_reason),
         updated_at = now()
     WHERE id = $1
     RETURNING id, business_unit_id, customer_id, assigned_user_id, title, stage,
       estimated_value::text, intake_term, country, program, university, drop_off_reason,
       vertical_stage, transferred_from_lead_id,
       metadata, created_at, updated_at`,
    [id, stage, drop_off_reason ?? null]
  );
  const row = rows[0];
  return row ? normalizeLeadRow(row) : null;
}

export async function updateLeadVerticalStage(
  leadId: string,
  verticalKey: string,
  actorUserId: string | null,
  note?: string | null,
  drop_off_reason?: string | null
): Promise<LeadRow | null> {
  return withTransaction(async (client) => {
    const existing = await findLeadByIdWithClient(client, leadId);
    if (!existing) return null;

    const ps = await pipelineStageModel.findStageByKeys(
      existing.business_unit_id,
      verticalKey
    );
    if (!ps) {
      throw new Error("Invalid vertical stage for this business unit");
    }
    const aggregate = mapVerticalToAggregateStage(ps);

    await client.query(
      `INSERT INTO lead_stage_events (lead_id, user_id, from_vertical_stage, to_vertical_stage, from_stage, to_stage, note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        leadId,
        actorUserId,
        existing.vertical_stage,
        verticalKey,
        existing.stage,
        aggregate,
        note ?? null,
      ]
    );

    const { rows } = await client.query<LeadRow>(
      `UPDATE leads
       SET vertical_stage = $2,
           stage = $3,
           drop_off_reason = COALESCE($4, drop_off_reason),
           updated_at = now()
       WHERE id = $1
       RETURNING id, business_unit_id, customer_id, assigned_user_id, title, stage,
         estimated_value::text, intake_term, country, program, university, drop_off_reason,
         vertical_stage, transferred_from_lead_id,
         metadata, created_at, updated_at`,
      [leadId, verticalKey, aggregate, drop_off_reason ?? null]
    );
    const row = rows[0];
    return row ? normalizeLeadRow(row) : null;
  });
}

export async function transferLeadToBusinessUnit(input: {
  fromLeadId: string;
  toBusinessUnitId: string;
  title?: string;
  assigned_user_id?: string | null;
  reason?: string | null;
  createdByUserId: string | null;
}): Promise<{ newLead: LeadRow; fromLead: LeadRow }> {
  return withTransaction(async (client) => {
    const fromLead = await findLeadByIdWithClient(client, input.fromLeadId);
    if (!fromLead) {
      throw new Error("Source lead not found");
    }
    if (fromLead.business_unit_id === input.toBusinessUnitId) {
      throw new Error("Target business unit must differ from current");
    }

    const first = await pipelineStageModel.getFirstStageForBusinessUnit(
      input.toBusinessUnitId
    );
    if (!first) throw new Error("Target BU has no pipeline stages");

    const aggregate = mapVerticalToAggregateStage(first);
    const title = input.title?.trim() || `Transferred: ${fromLead.title}`;

    const { rows } = await client.query<LeadRow>(
      `INSERT INTO leads (
         business_unit_id, customer_id, assigned_user_id, title, stage, vertical_stage,
         estimated_value, intake_term, country, program, university, drop_off_reason,
         metadata, transferred_from_lead_id
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, COALESCE($13::jsonb, '{}'::jsonb), $14)
       RETURNING id, business_unit_id, customer_id, assigned_user_id, title, stage,
         estimated_value::text, intake_term, country, program, university, drop_off_reason,
         vertical_stage, transferred_from_lead_id,
         metadata, created_at, updated_at`,
      [
        input.toBusinessUnitId,
        fromLead.customer_id,
        input.assigned_user_id ?? fromLead.assigned_user_id,
        title,
        aggregate,
        first.stage_key,
        fromLead.estimated_value ? Number(fromLead.estimated_value) : null,
        fromLead.intake_term,
        fromLead.country,
        fromLead.program,
        fromLead.university,
        null,
        fromLead.metadata,
        fromLead.id,
      ]
    );
    const newLead = rows[0];
    if (!newLead) throw new Error("Failed to create transferred lead");

    await client.query(
      `INSERT INTO lead_transfers (from_lead_id, to_lead_id, reason, created_by)
       VALUES ($1, $2, $3, $4)`,
      [
        fromLead.id,
        newLead.id,
        input.reason ?? null,
        input.createdByUserId,
      ]
    );

    return {
      newLead: normalizeLeadRow(newLead),
      fromLead: normalizeLeadRow(fromLead),
    };
  });
}

export async function listLeads(filter: ListLeadsFilter): Promise<LeadRow[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (filter.business_unit_id) {
    conditions.push(`business_unit_id = $${i++}`);
    params.push(filter.business_unit_id);
  }
  if (filter.stage) {
    conditions.push(`stage = $${i++}`);
    params.push(filter.stage);
  }
  if (filter.vertical_stage) {
    conditions.push(`vertical_stage = $${i++}`);
    params.push(filter.vertical_stage);
  }
  if (filter.intake_term) {
    conditions.push(`intake_term = $${i++}`);
    params.push(filter.intake_term);
  }
  if (filter.assigned_user_id) {
    conditions.push(`assigned_user_id = $${i++}`);
    params.push(filter.assigned_user_id);
  }

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const limit = Math.min(filter.limit ?? 50, 200);
  params.push(limit);

  const { rows } = await pool.query<LeadRow>(
    `${leadSelect} ${where} ORDER BY updated_at DESC LIMIT $${i}`,
    params
  );
  return rows.map(normalizeLeadRow);
}

export async function findLeadById(id: string): Promise<LeadRow | null> {
  const { rows } = await pool.query<LeadRow>(`${leadSelect} WHERE id = $1`, [id]);
  const row = rows[0];
  return row ? normalizeLeadRow(row) : null;
}

async function findLeadByIdWithClient(
  client: PoolClient,
  id: string
): Promise<LeadRow | null> {
  const { rows } = await client.query<LeadRow>(`${leadSelect} WHERE id = $1`, [id]);
  const row = rows[0];
  return row ? normalizeLeadRow(row) : null;
}

export async function updateLeadAssignee(
  id: string,
  assigned_user_id: string | null
): Promise<LeadRow | null> {
  const { rows } = await pool.query<LeadRow>(
    `UPDATE leads SET assigned_user_id = $2, updated_at = now()
     WHERE id = $1
     RETURNING id, business_unit_id, customer_id, assigned_user_id, title, stage,
       estimated_value::text, intake_term, country, program, university, drop_off_reason,
       vertical_stage, transferred_from_lead_id,
       metadata, created_at, updated_at`,
    [id, assigned_user_id]
  );
  const row = rows[0];
  return row ? normalizeLeadRow(row) : null;
}

export async function counselorConversionStats(): Promise<
  { user_id: string; full_name: string; won: string; total: string }[]
> {
  const { rows } = await pool.query<{
    user_id: string;
    full_name: string;
    won: string;
    total: string;
  }>(
    `SELECT u.id::text AS user_id,
            u.full_name,
            SUM(CASE WHEN l.stage = 'WON' THEN 1 ELSE 0 END)::text AS won,
            COUNT(l.id)::text AS total
     FROM users u
     LEFT JOIN leads l ON l.assigned_user_id = u.id
     GROUP BY u.id, u.full_name
     HAVING COUNT(l.id) > 0
     ORDER BY u.full_name`
  );
  return rows;
}

function normalizeLeadRow(row: LeadRow): LeadRow {
  if (row.metadata && typeof row.metadata === "string") {
    try {
      row.metadata = JSON.parse(row.metadata as unknown as string) as Record<
        string,
        unknown
      >;
    } catch {
      row.metadata = {};
    }
  }
  return row;
}
