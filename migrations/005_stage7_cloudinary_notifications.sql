BEGIN;

-- Add primary flag and updated_at to product_images
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS is_primary boolean NOT NULL DEFAULT false;
ALTER TABLE product_images ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Ensure at most one primary image exists per product
CREATE UNIQUE INDEX IF NOT EXISTS product_images_one_primary_idx 
ON product_images (product_id) 
WHERE is_primary = true;

-- Enhance notification_outbox with lease and retry metadata
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS lease_id uuid;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS lease_expires_at timestamptz;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS provider_message_id text;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS failure_category text;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS last_attempted_at timestamptz;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS max_attempts int NOT NULL DEFAULT 5;
ALTER TABLE notification_outbox ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Index for claiming outbox jobs with concurrency lock and crashed worker recovery
CREATE INDEX IF NOT EXISTS notification_outbox_claim_idx 
ON notification_outbox(status, next_attempt_at, lease_expires_at);

-- Durable cleanup table for orphaned or failed Cloudinary image deletions
CREATE TABLE IF NOT EXISTS cloudinary_deletion_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cloudinary_public_id text NOT NULL,
  status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PROCESSING','DELETED','FAILED')),
  attempts int NOT NULL DEFAULT 0,
  next_attempt_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS cloudinary_deletion_queue_pending_idx 
ON cloudinary_deletion_queue(status, next_attempt_at) 
WHERE status IN ('PENDING', 'FAILED');

INSERT INTO schema_migrations (version) VALUES ('005_stage7_cloudinary_notifications') ON CONFLICT (version) DO NOTHING;

COMMIT;

