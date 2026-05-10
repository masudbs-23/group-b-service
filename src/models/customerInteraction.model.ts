import { pool } from "../config/database";

export interface CustomerInteractionRow {
  id: string;
  customer_id: string;
  user_id: string | null;
  lead_id: string | null;
  channel: string;
  body: string;
  voice_note_url: string | null;
  location: Record<string, unknown> | null;
  created_at: Date;
}

export async function listByCustomer(
  customerId: string,
  limit = 100
): Promise<CustomerInteractionRow[]> {
  const { rows } = await pool.query<CustomerInteractionRow>(
    `SELECT id, customer_id, user_id, lead_id, channel, body, voice_note_url,
            location, created_at
     FROM customer_interactions WHERE customer_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [customerId, limit]
  );
  return rows.map(normalizeLocation);
}

export async function createInteraction(input: {
  customer_id: string;
  user_id?: string | null;
  lead_id?: string | null;
  channel?: string;
  body: string;
  voice_note_url?: string | null;
  location?: Record<string, unknown> | null;
}): Promise<CustomerInteractionRow> {
  const { rows } = await pool.query<CustomerInteractionRow>(
    `INSERT INTO customer_interactions (customer_id, user_id, lead_id, channel, body, voice_note_url, location)
     VALUES ($1, $2, $3, COALESCE($4, 'NOTE'), $5, $6, COALESCE($7::jsonb, NULL))
     RETURNING id, customer_id, user_id, lead_id, channel, body, voice_note_url, location, created_at`,
    [
      input.customer_id,
      input.user_id ?? null,
      input.lead_id ?? null,
      input.channel ?? null,
      input.body,
      input.voice_note_url ?? null,
      input.location ? JSON.stringify(input.location) : null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create interaction");
  return normalizeLocation(row);
}

function normalizeLocation(
  row: CustomerInteractionRow
): CustomerInteractionRow {
  if (row.location && typeof row.location === "string") {
    try {
      row.location = JSON.parse(row.location as unknown as string) as Record<
        string,
        unknown
      >;
    } catch {
      row.location = null;
    }
  }
  return row;
}
