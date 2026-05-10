import { pool } from "../config/database";

export interface DealerRow {
  id: string;
  name: string;
  region: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  created_at: Date;
}

export async function createDealer(input: {
  name: string;
  region?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
}): Promise<DealerRow> {
  const { rows } = await pool.query<DealerRow>(
    `INSERT INTO dealers (name, region, contact_email, contact_phone)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, region, contact_email, contact_phone, created_at`,
    [
      input.name,
      input.region ?? null,
      input.contact_email ?? null,
      input.contact_phone ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create dealer");
  return row;
}

export async function listDealers(limit = 200): Promise<DealerRow[]> {
  const { rows } = await pool.query<DealerRow>(
    `SELECT id, name, region, contact_email, contact_phone, created_at
     FROM dealers ORDER BY name LIMIT $1`,
    [limit]
  );
  return rows;
}
