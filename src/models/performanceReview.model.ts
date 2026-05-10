import { pool } from "../config/database";

export type PerformanceBand = "SAFE" | "RISK" | "CRITICAL";
export type WarningState =
  | "NONE"
  | "WARNING"
  | "FINAL_WARNING"
  | "REPLACEMENT_PENDING"
  | "NORMAL";

export interface PerformanceReviewRow {
  id: string;
  user_id: string;
  period_month: string;
  achievement_pct: string;
  band: PerformanceBand;
  consecutive_underperform_months: number;
  warning_state: WarningState;
  underperform_reason: string | null;
  created_at: Date;
}

function bandFromAchievement(
  pct: number,
  safeMin: number,
  riskMin: number
): PerformanceBand {
  if (pct >= safeMin) return "SAFE";
  if (pct >= riskMin) return "RISK";
  return "CRITICAL";
}

export async function upsertMonthlyReview(input: {
  user_id: string;
  period_month: string;
  achievement_pct: number;
  safe_min: number;
  risk_min: number;
  threshold: number;
  underperform_reason?: string | null;
}): Promise<PerformanceReviewRow> {
  const band = bandFromAchievement(
    input.achievement_pct,
    input.safe_min,
    input.risk_min
  );

  const { rows: prevRows } = await pool.query<{ c: number }>(
    `SELECT COUNT(*)::int AS c FROM performance_reviews
     WHERE user_id = $1 AND period_month < $2::date AND band = 'CRITICAL'`,
    [input.user_id, input.period_month]
  );
  const prevCritical = prevRows[0]?.c ?? 0;

  let consecutive = band === "CRITICAL" ? 1 : 0;
  if (band === "CRITICAL" && prevCritical > 0) {
    consecutive = Math.min(prevCritical + 1, 12);
  }

  let warning_state: WarningState = "NORMAL";
  if (band === "CRITICAL" && input.achievement_pct < input.threshold) {
    if (consecutive >= 3) warning_state = "REPLACEMENT_PENDING";
    else if (consecutive === 2) warning_state = "FINAL_WARNING";
    else if (consecutive === 1) warning_state = "WARNING";
  }

  const { rows } = await pool.query<PerformanceReviewRow>(
    `INSERT INTO performance_reviews (
       user_id, period_month, achievement_pct, band, consecutive_underperform_months, warning_state, underperform_reason
     ) VALUES ($1, $2::date, $3, $4::performance_band, $5, $6::warning_state, $7)
     ON CONFLICT (user_id, period_month) DO UPDATE SET
       achievement_pct = EXCLUDED.achievement_pct,
       band = EXCLUDED.band,
       consecutive_underperform_months = EXCLUDED.consecutive_underperform_months,
       warning_state = EXCLUDED.warning_state,
       underperform_reason = EXCLUDED.underperform_reason
     RETURNING id, user_id, period_month::text, achievement_pct::text, band, consecutive_underperform_months, warning_state, underperform_reason, created_at`,
    [
      input.user_id,
      input.period_month,
      input.achievement_pct,
      band,
      consecutive,
      warning_state,
      input.underperform_reason ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to upsert performance review");
  return row;
}

export async function listReviewsForUser(
  userId: string
): Promise<PerformanceReviewRow[]> {
  const { rows } = await pool.query<PerformanceReviewRow>(
    `SELECT id, user_id, period_month::text, achievement_pct::text, band, consecutive_underperform_months, warning_state, underperform_reason, created_at
     FROM performance_reviews WHERE user_id = $1 ORDER BY period_month DESC`,
    [userId]
  );
  return rows;
}
