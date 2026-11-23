BEGIN;
CREATE INDEX IF NOT EXISTS products_search_code_idx ON products (lower(product_code));
INSERT INTO schema_migrations (version) VALUES ('002_stage4_indexes') ON CONFLICT (version) DO NOTHING;
COMMIT;

