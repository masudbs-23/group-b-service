import { pool } from "../config/database";
import type { UserRow, UserRole } from "../types/domain";

export interface CreateUserInput {
  email: string;
  full_name: string;
  role?: UserRole;
  business_unit_id?: string | null;
  password_hash?: string | null;
}

export async function countUsers(): Promise<number> {
  const { rows } = await pool.query<{ c: string }>(
    `SELECT COUNT(*)::text AS c FROM users`
  );
  return Number(rows[0]?.c ?? 0);
}

export async function createUser(input: CreateUserInput): Promise<UserRow> {
  const { rows } = await pool.query<UserRow>(
    `INSERT INTO users (email, full_name, role, business_unit_id, password_hash)
     VALUES ($1, $2, COALESCE($3, 'SALES_EXECUTIVE'), $4, $5)
     RETURNING id, email, full_name, role, business_unit_id, created_at`,
    [
      input.email,
      input.full_name,
      input.role ?? null,
      input.business_unit_id ?? null,
      input.password_hash ?? null,
    ]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create user");
  return row;
}

export async function findUserById(id: string): Promise<UserRow | null> {
  const { rows } = await pool.query<UserRow>(
    `SELECT id, email, full_name, role, business_unit_id, created_at FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

export type UserAuthRow = UserRow & { password_hash: string | null };

export async function findUserAuthByEmail(
  email: string
): Promise<UserAuthRow | null> {
  const { rows } = await pool.query<UserAuthRow>(
    `SELECT id, email, full_name, role, business_unit_id, created_at, password_hash
     FROM users WHERE lower(email) = lower($1)`,
    [email]
  );
  return rows[0] ?? null;
}

export async function listUsersByBusinessUnit(
  businessUnitId: string
): Promise<UserRow[]> {
  const { rows } = await pool.query<UserRow>(
    `SELECT id, email, full_name, role, business_unit_id, created_at
     FROM users WHERE business_unit_id = $1 ORDER BY full_name`,
    [businessUnitId]
  );
  return rows;
}

export async function listUsers(limit = 100): Promise<UserRow[]> {
  const { rows } = await pool.query<UserRow>(
    `SELECT id, email, full_name, role, business_unit_id, created_at
     FROM users ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  return rows;
}
