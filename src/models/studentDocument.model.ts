import { pool } from "../config/database";

export interface StudentDocumentRow {
  id: string;
  lead_id: string;
  doc_type: string;
  received: boolean;
  notes: string | null;
  created_at: Date;
}

export async function listByLead(leadId: string): Promise<StudentDocumentRow[]> {
  const { rows } = await pool.query<StudentDocumentRow>(
    `SELECT id, lead_id, doc_type, received, notes, created_at
     FROM student_documents WHERE lead_id = $1 ORDER BY created_at`,
    [leadId]
  );
  return rows;
}

export async function createDoc(input: {
  lead_id: string;
  doc_type: string;
  received?: boolean;
  notes?: string | null;
}): Promise<StudentDocumentRow> {
  const { rows } = await pool.query<StudentDocumentRow>(
    `INSERT INTO student_documents (lead_id, doc_type, received, notes)
     VALUES ($1, $2, COALESCE($3, false), $4)
     RETURNING id, lead_id, doc_type, received, notes, created_at`,
    [input.lead_id, input.doc_type, input.received ?? false, input.notes ?? null]
  );
  const row = rows[0];
  if (!row) throw new Error("Failed to create document");
  return row;
}

export async function updateDoc(
  id: string,
  patch: { received?: boolean; notes?: string | null }
): Promise<StudentDocumentRow | null> {
  const { rows } = await pool.query<StudentDocumentRow>(
    `UPDATE student_documents
     SET received = COALESCE($2, received),
         notes = COALESCE($3, notes)
     WHERE id = $1
     RETURNING id, lead_id, doc_type, received, notes, created_at`,
    [id, patch.received ?? null, patch.notes ?? null]
  );
  return rows[0] ?? null;
}
