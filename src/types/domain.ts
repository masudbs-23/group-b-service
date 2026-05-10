export type BusinessUnitCode = "EDUCATION" | "SERVICE" | "PRODUCT";

export type UserRole =
  | "GROUP_ADMIN"
  | "BUSINESS_UNIT_HEAD"
  | "TEAM_MANAGER"
  | "SALES_EXECUTIVE";

export type LeadStage = "NEW" | "QUALIFIED" | "IN_PROGRESS" | "WON" | "LOST";

export type TargetStatus =
  | "DRAFT"
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "NEEDS_REVISION"
  | "LOCKED";

export interface BusinessUnitRow {
  id: string;
  code: BusinessUnitCode;
  name: string;
  created_at: Date;
}

export interface UserRow {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  business_unit_id: string | null;
  created_at: Date;
}

export interface CustomerRow {
  id: string;
  display_name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at: Date;
}

export interface LeadRow {
  id: string;
  business_unit_id: string;
  customer_id: string | null;
  assigned_user_id: string | null;
  title: string;
  stage: LeadStage;
  estimated_value: string | null;
  intake_term: string | null;
  country: string | null;
  program: string | null;
  university: string | null;
  drop_off_reason: string | null;
  vertical_stage: string | null;
  transferred_from_lead_id: string | null;
  metadata: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface SalesTargetRow {
  id: string;
  user_id: string;
  business_unit_id: string | null;
  period_start: string;
  period_end: string;
  revenue_target: string | null;
  units_target: number | null;
  conversion_target_pct: string | null;
  status: TargetStatus;
  supervisor_comment: string | null;
  submitted_at: Date;
  decided_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
