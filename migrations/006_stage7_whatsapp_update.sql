BEGIN;

-- Allow SKIPPED status for disabled notification providers
ALTER TABLE notification_outbox DROP CONSTRAINT IF EXISTS notification_outbox_status_check;
ALTER TABLE notification_outbox ADD CONSTRAINT notification_outbox_status_check 
CHECK (status IN ('PENDING','PROCESSING','SENT','FAILED','SKIPPED'));

INSERT INTO schema_migrations (version) VALUES ('006_stage7_whatsapp_update') ON CONFLICT (version) DO NOTHING;

COMMIT;

