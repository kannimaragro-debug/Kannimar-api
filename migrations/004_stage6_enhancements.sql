BEGIN;

-- Add verification, audit, and remark fields to payments
ALTER TABLE payments ADD COLUMN IF NOT EXISTS recorded_by uuid REFERENCES users(id);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS remark text;

-- Add delivered_at completion timestamp to orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at timestamptz;

-- Unique partial index on verified transaction reference numbers (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS payments_verified_ref_idx 
ON payments (lower(reference_number)) 
WHERE status = 'RECEIVED' AND reference_number IS NOT NULL AND length(btrim(reference_number)) > 0;

-- Additional indexes for performance
CREATE INDEX IF NOT EXISTS payments_order_id_idx ON payments(order_id);
CREATE INDEX IF NOT EXISTS payments_verified_at_idx ON payments(verified_at DESC) WHERE status = 'RECEIVED';

INSERT INTO schema_migrations (version) VALUES ('004_stage6_enhancements') ON CONFLICT (version) DO NOTHING;

COMMIT;

