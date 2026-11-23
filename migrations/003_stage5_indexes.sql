BEGIN;
CREATE INDEX IF NOT EXISTS user_addresses_user_id_idx ON user_addresses(user_id);
CREATE INDEX IF NOT EXISTS users_role_idx ON users(role);
INSERT INTO schema_migrations (version) VALUES ('003_stage5_indexes') ON CONFLICT (version) DO NOTHING;
COMMIT;

