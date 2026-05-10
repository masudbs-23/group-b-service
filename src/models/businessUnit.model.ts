import { pool } from "../config/database";
import type { BusinessUnitRow } from "../types/domain";

export async function findAllBusinessUnits(): Promise<BusinessUnitRow[]> {
  const { rows } = await pool.query<BusinessUnitRow>(
    `SELECT id, code, name, created_at FROM business_units ORDER BY code`
  );
  return rows;
}

export async function findBusinessUnitByCode(
  code: string
): Promise<BusinessUnitRow | null> {
  const { rows } = await pool.query<BusinessUnitRow>(
    `SELECT id, code, name, created_at FROM business_units WHERE code = $1`,
    [code]
  );
  return rows[0] ?? null;
}

export async function findBusinessUnitById(
  id: string
): Promise<BusinessUnitRow | null> {
  const { rows } = await pool.query<BusinessUnitRow>(
    `SELECT id, code, name, created_at FROM business_units WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}
