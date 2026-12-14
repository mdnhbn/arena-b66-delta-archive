-- CyberNest payments. Run once in the learning database (Neon SQL editor)
-- before switching PAYMENTS_ENABLED=1. Safe to re-run.
CREATE TABLE IF NOT EXISTS learning.payment_orders (
  id text PRIMARY KEY,
  user_id uuid NOT NULL,
  course_id text NOT NULL,
  provider text NOT NULL CHECK (provider IN ('stripe','paypal','bkash','manual')),
  currency text NOT NULL CHECK (currency IN ('BDT','USD','SAR','EUR','GBP')),
  total_minor bigint NOT NULL CHECK (total_minor > 0),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','redirected','manual_review','paid','failed','expired','refunded')),
  provider_ref text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS payment_orders_user_idx ON learning.payment_orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payment_orders_status_idx ON learning.payment_orders(status, created_at DESC);
CREATE TABLE IF NOT EXISTS learning.payment_webhook_events (
  provider text NOT NULL,
  event_id text NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (provider, event_id)
);
