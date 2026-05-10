import { pool } from "../config/database";

export type NotificationCategory =
  | "TARGET_SUBMITTED"
  | "TARGET_APPROVED"
  | "TARGET_REVISION"
  | "PERFORMANCE_WARNING"
  | "PERFORMANCE_FINAL"
  | "REPLACEMENT_TRIGGERED"
  | "STOCK_ALERT"
  | "GENERIC";

export interface NotificationRow {
  id: string;
  user_id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  metadata: Record<string, unknown>;
  read_at: Date | null;
  created_at: Date;
}

export async function createNotification(input: {
  user_id: string;
  category?: NotificationCategory;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
}): Promise<NotificationRow> {
  const { rows } = await pool.query<NotificationRow>(
    `INSERT INTO notifications (user_id, category, title, body, metadata)
     VALUES ($1, COALESCE($2, 'GENERIC'), $3, $4, COALESCE($5::jsonb, '{}'::jsonb))
     RETURNING id, user_id, category, title, body, metadata, read_at, created_at`,
    [
      input.user_id,
      input.category ?? null,
      input.title,
      input.body,
      input.metadata ?? {},
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create notification");
  return normalizeMeta(row);
}

export async function listForUser(
  userId: string,
  unreadOnly = false,
  limit = 100
): Promise<NotificationRow[]> {
  const where = unreadOnly ? "AND read_at IS NULL" : "";
  const { rows } = await pool.query<NotificationRow>(
    `SELECT id, user_id, category, title, body, metadata, read_at, created_at
     FROM notifications WHERE user_id = $1 ${where}
     ORDER BY created_at DESC LIMIT $2`,
    [userId, limit]
  );
  return rows.map(normalizeMeta);
}

export async function markRead(id: string, userId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `UPDATE notifications SET read_at = now() WHERE id = $1 AND user_id = $2`,
    [id, userId]
  );
  return (rowCount ?? 0) > 0;
}

function normalizeMeta(row: NotificationRow): NotificationRow {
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
