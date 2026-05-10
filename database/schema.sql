-- Group Business Operating System — core schema (Phase 1 foundation)
-- Run via: npm run db:migrate (requires DATABASE_URL)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE business_unit_code AS ENUM ('EDUCATION', 'SERVICE', 'PRODUCT');

CREATE TYPE user_role AS ENUM (
  'GROUP_ADMIN',
  'BUSINESS_UNIT_HEAD',
  'TEAM_MANAGER',
  'SALES_EXECUTIVE'
);

CREATE TYPE lead_stage AS ENUM (
  'NEW',
  'QUALIFIED',
  'IN_PROGRESS',
  'WON',
  'LOST'
);

CREATE TYPE target_status AS ENUM (
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'NEEDS_REVISION',
  'LOCKED'
);

CREATE TABLE business_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code business_unit_code NOT NULL UNIQUE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'SALES_EXECUTIVE',
  business_unit_id UUID REFERENCES business_units (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_unit_id UUID NOT NULL REFERENCES business_units (id),
  customer_id UUID REFERENCES customers (id),
  assigned_user_id UUID REFERENCES users (id),
  title TEXT NOT NULL,
  stage lead_stage NOT NULL DEFAULT 'NEW',
  estimated_value NUMERIC(14, 2),
  intake_term TEXT,
  country TEXT,
  program TEXT,
  drop_off_reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sales_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  business_unit_id UUID REFERENCES business_units (id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  revenue_target NUMERIC(14, 2),
  units_target INTEGER,
  conversion_target_pct NUMERIC(5, 2),
  status target_status NOT NULL DEFAULT 'PENDING_APPROVAL',
  supervisor_comment TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_leads_bu_stage ON leads (business_unit_id, stage);
CREATE INDEX idx_leads_assigned ON leads (assigned_user_id);
CREATE INDEX idx_targets_user_period ON sales_targets (user_id, period_start, period_end);

INSERT INTO business_units (code, name) VALUES
  ('EDUCATION', 'Education'),
  ('SERVICE', 'Service'),
  ('PRODUCT', 'Product')
ON CONFLICT (code) DO NOTHING;
