import { pool } from "../config/database";

export interface OrganizationSettingsRow {
  id: number;
  min_performance_threshold_pct: string;
  band_safe_min_pct: string;
  band_risk_min_pct: string;
  updated_at: Date;
}

export async function getOrganizationSettings(): Promise<OrganizationSettingsRow> {
  const { rows } = await pool.query<OrganizationSettingsRow>(
    `SELECT id, min_performance_threshold_pct::text, band_safe_min_pct::text, band_risk_min_pct::text, updated_at
     FROM organization_settings WHERE id = 1`
  );
  const row = rows[0];
  if (!row) throw new Error("Organization settings not initialized");
  return row;
}

export async function updateOrganizationSettings(patch: {
  min_performance_threshold_pct?: number;
  band_safe_min_pct?: number;
  band_risk_min_pct?: number;
}): Promise<OrganizationSettingsRow> {
  const { rows } = await pool.query<OrganizationSettingsRow>(
    `UPDATE organization_settings SET
       min_performance_threshold_pct = COALESCE($1, min_performance_threshold_pct),
       band_safe_min_pct = COALESCE($2, band_safe_min_pct),
       band_risk_min_pct = COALESCE($3, band_risk_min_pct),
       updated_at = now()
     WHERE id = 1
     RETURNING id, min_performance_threshold_pct::text, band_safe_min_pct::text, band_risk_min_pct::text, updated_at`,
    [
      patch.min_performance_threshold_pct ?? null,
      patch.band_safe_min_pct ?? null,
      patch.band_risk_min_pct ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to update settings");
  return row;
}
