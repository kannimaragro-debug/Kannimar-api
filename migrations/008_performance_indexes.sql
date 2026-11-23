BEGIN;

-- 1. Accelerate JWT session verification in JwtAuthGuard
CREATE INDEX IF NOT EXISTS auth_sessions_lookup_idx ON auth_sessions(id, revoked_at, expires_at);

-- 2. Accelerate order items lookups by product_id
CREATE INDEX IF NOT EXISTS order_items_product_id_idx ON order_items(product_id);

-- 3. Accelerate cart items lookups by product_id
CREATE INDEX IF NOT EXISTS cart_items_product_id_idx ON cart_items(product_id);

-- 4. Accelerate payment lookups by order_id
CREATE INDEX IF NOT EXISTS payments_order_id_idx ON payments(order_id);

-- Record migration in schema_migrations
INSERT INTO schema_migrations (version) VALUES ('008_performance_indexes') ON CONFLICT (version) DO NOTHING;

COMMIT;

