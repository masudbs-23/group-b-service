import type { Request, Response } from "express";
import { pool } from "../config/database";

export async function health(_req: Request, res: Response): Promise<void> {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
}
