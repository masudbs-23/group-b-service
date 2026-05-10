-- Extended schema: vertical pipelines, finance, product, performance, notifications, approvals
-- Safe to re-run on existing databases (uses IF NOT EXISTS / IF NOT EXISTS columns)

CREATE TABLE IF NOT EXISTS pipeline_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_unit_id UUID NOT NULL REFERENCES business_units (id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL,
  label TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_won BOOLEAN NOT NULL DEFAULT false,
  is_lost BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (business_unit_id, stage_key)
);

CREATE TABLE IF NOT EXISTS organization_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  min_performance_threshold_pct NUMERIC(5, 2) NOT NULL DEFAULT 60.00,
  band_safe_min_pct NUMERIC(5, 2) NOT NULL DEFAULT 80.00,
  band_risk_min_pct NUMERIC(5, 2) NOT NULL DEFAULT 60.00,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO organization_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;

CREATE TABLE IF NOT EXISTS student_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  doc_type TEXT NOT NULL,
  received BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customer_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  user_id UUID REFERENCES users (id),
  lead_id UUID REFERENCES leads (id),
  channel TEXT NOT NULL DEFAULT 'NOTE',
  body TEXT NOT NULL,
  voice_note_url TEXT,
  location JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lead_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_lead_id UUID NOT NULL REFERENCES leads (id),
  to_lead_id UUID NOT NULL REFERENCES leads (id),
  reason TEXT,
  created_by UUID REFERENCES users (id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE leads ADD COLUMN IF NOT EXISTS vertical_stage TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS university TEXT;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS transferred_from_lead_id UUID REFERENCES leads (id);

CREATE TABLE IF NOT EXISTS lead_stage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  user_id UUID REFERENCES users (id),
  from_vertical_stage TEXT,
  to_vertical_stage TEXT,
  from_stage lead_stage,
  to_stage lead_stage,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS service_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE,
  delivery_status TEXT NOT NULL DEFAULT 'ONGOING',
  repeat_client BOOLEAN NOT NULL DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$ BEGIN
  CREATE TYPE invoice_status AS ENUM ('DRAFT', 'PENDING', 'PARTIAL', 'PAID', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers (id),
  lead_id UUID REFERENCES leads (id),
  invoice_number TEXT NOT NULL UNIQUE,
  total_amount NUMERIC(14, 2) NOT NULL,
  due_date DATE,
  milestone_label TEXT,
  status invoice_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices (id) ON DELETE CASCADE,
  amount NUMERIC(14, 2) NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  method TEXT,
  is_partial BOOLEAN NOT NULL DEFAULT false
);

DO $$ BEGIN
  CREATE TYPE refund_status AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID REFERENCES payments (id),
  lead_id UUID REFERENCES leads (id),
  amount NUMERIC(14, 2) NOT NULL,
  reason TEXT,
  status refund_status NOT NULL DEFAULT 'REQUESTED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dealers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  region TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  cost_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(14, 2) NOT NULL DEFAULT 0,
  reorder_level_qty INT NOT NULL DEFAULT 0,
  stock_qty INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  qty_delta INT NOT NULL,
  reason TEXT NOT NULL,
  ref_type TEXT,
  ref_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers (id),
  dealer_id UUID REFERENCES dealers (id),
  lead_id UUID REFERENCES leads (id),
  status order_status NOT NULL DEFAULT 'PENDING',
  placed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products (id),
  qty INT NOT NULL,
  unit_price NUMERIC(14, 2) NOT NULL
);

DO $$ BEGIN
  CREATE TYPE commission_status AS ENUM ('PENDING', 'APPROVED', 'PAID');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  lead_id UUID REFERENCES leads (id),
  order_id UUID REFERENCES orders (id),
  amount NUMERIC(14, 2) NOT NULL,
  rule_label TEXT,
  status commission_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS revenue_splits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commission_id UUID NOT NULL REFERENCES commissions (id) ON DELETE CASCADE,
  party_name TEXT NOT NULL,
  percent_share NUMERIC(6, 3) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL
);

DO $$ BEGIN
  CREATE TYPE approval_type AS ENUM ('DISCOUNT', 'SPECIAL_PRICING', 'COMMISSION_VALIDATION');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS approval_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type approval_type NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}',
  status approval_status NOT NULL DEFAULT 'PENDING',
  requester_id UUID NOT NULL REFERENCES users (id),
  approver_id UUID REFERENCES users (id),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at TIMESTAMPTZ
);

DO $$ BEGIN
  CREATE TYPE notification_category AS ENUM (
    'TARGET_SUBMITTED',
    'TARGET_APPROVED',
    'TARGET_REVISION',
    'PERFORMANCE_WARNING',
    'PERFORMANCE_FINAL',
    'REPLACEMENT_TRIGGERED',
    'STOCK_ALERT',
    'GENERIC'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  category notification_category NOT NULL DEFAULT 'GENERIC',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$ BEGIN
  CREATE TYPE performance_band AS ENUM ('SAFE', 'RISK', 'CRITICAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  CREATE TYPE warning_state AS ENUM ('NONE', 'WARNING', 'FINAL_WARNING', 'REPLACEMENT_PENDING', 'NORMAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS performance_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  period_month DATE NOT NULL,
  achievement_pct NUMERIC(6, 2) NOT NULL,
  band performance_band NOT NULL,
  consecutive_underperform_months INT NOT NULL DEFAULT 0,
  warning_state warning_state NOT NULL DEFAULT 'NONE',
  underperform_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, period_month)
);

CREATE TABLE IF NOT EXISTS target_progress_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sales_target_id UUID NOT NULL REFERENCES sales_targets (id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  revenue_achieved NUMERIC(14, 2) NOT NULL DEFAULT 0,
  units_achieved INT NOT NULL DEFAULT 0,
  conversion_pct NUMERIC(6, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sales_target_id, snapshot_date)
);

DO $$ BEGIN
  CREATE TYPE hr_case_status AS ENUM ('OPEN', 'IN_PROGRESS', 'CLOSED', 'REPLACED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS hr_replacement_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (id),
  initiated_by UUID REFERENCES users (id),
  status hr_case_status NOT NULL DEFAULT 'OPEN',
  replacement_user_id UUID REFERENCES users (id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_docs_lead ON student_documents (lead_id);
CREATE INDEX IF NOT EXISTS idx_interactions_customer ON customer_interactions (customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices (customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_performance_user_month ON performance_reviews (user_id, period_month);
CREATE INDEX IF NOT EXISTS idx_leads_vertical ON leads (business_unit_id, vertical_stage);

-- Seed pipeline stages per business unit (idempotent)
INSERT INTO pipeline_stages (business_unit_id, stage_key, label, sort_order, is_won, is_lost)
SELECT bu.id, v.stage_key, v.label, v.sort_order, v.is_won, v.is_lost
FROM business_units bu
CROSS JOIN (VALUES
  ('LEAD', 'Lead', 10, false, false),
  ('COUNSELING', 'Counseling', 20, false, false),
  ('APPLICATION', 'Application', 30, false, false),
  ('OFFER', 'Offer', 40, false, false),
  ('VISA', 'Visa', 50, false, false),
  ('ENROLLMENT', 'Enrollment', 60, true, false),
  ('DROPPED', 'Dropped', 70, false, true)
) AS v(stage_key, label, sort_order, is_won, is_lost)
WHERE bu.code = 'EDUCATION'
ON CONFLICT (business_unit_id, stage_key) DO NOTHING;

INSERT INTO pipeline_stages (business_unit_id, stage_key, label, sort_order, is_won, is_lost)
SELECT bu.id, v.stage_key, v.label, v.sort_order, v.is_won, v.is_lost
FROM business_units bu
CROSS JOIN (VALUES
  ('CLIENT_ONBOARDING', 'Client onboarding', 10, false, false),
  ('PROPOSAL', 'Proposal', 20, false, false),
  ('NEGOTIATION', 'Negotiation', 30, false, false),
  ('DEAL_CLOSED', 'Deal closed', 40, true, false),
  ('DELIVERY_ONGOING', 'Delivery ongoing', 50, false, false),
  ('DELIVERY_COMPLETED', 'Delivery completed', 60, true, false),
  ('LOST', 'Lost', 70, false, true)
) AS v(stage_key, label, sort_order, is_won, is_lost)
WHERE bu.code = 'SERVICE'
ON CONFLICT (business_unit_id, stage_key) DO NOTHING;

INSERT INTO pipeline_stages (business_unit_id, stage_key, label, sort_order, is_won, is_lost)
SELECT bu.id, v.stage_key, v.label, v.sort_order, v.is_won, v.is_lost
FROM business_units bu
CROSS JOIN (VALUES
  ('INQUIRY', 'Inquiry', 10, false, false),
  ('QUOTATION', 'Quotation', 20, false, false),
  ('ORDER_PENDING', 'Order pending', 30, false, false),
  ('SHIPPED', 'Shipped', 40, false, false),
  ('DELIVERED', 'Delivered', 50, true, false),
  ('CANCELLED', 'Cancelled', 60, false, true)
) AS v(stage_key, label, sort_order, is_won, is_lost)
WHERE bu.code = 'PRODUCT'
ON CONFLICT (business_unit_id, stage_key) DO NOTHING;
