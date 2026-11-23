BEGIN;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE users (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_code text NOT NULL UNIQUE,
 full_name text NOT NULL, mobile varchar(20) NOT NULL UNIQUE, email text NOT NULL,
 password_hash text NOT NULL, role text NOT NULL CHECK(role IN ('ADMIN','CUSTOMER')),
 is_active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_ci_unique ON users (lower(email));
CREATE TABLE user_addresses (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id), recipient_name text NOT NULL,
 mobile varchar(20) NOT NULL, line1 text NOT NULL, line2 text, city text NOT NULL, state text NOT NULL,
 postal_code text NOT NULL, country text NOT NULL DEFAULT 'India', is_default boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX user_one_default_address ON user_addresses(user_id) WHERE is_default;
CREATE TABLE products (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_code text NOT NULL UNIQUE,
 name text NOT NULL, description text NOT NULL DEFAULT '', unit_price numeric(12,2) NOT NULL CHECK(unit_price >= 0),
 currency char(3) NOT NULL DEFAULT 'INR', is_active boolean NOT NULL DEFAULT false,
 inactive_remark text, created_by uuid REFERENCES users(id), updated_by uuid REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT product_inactive_remark CHECK (is_active OR (inactive_remark IS NOT NULL AND length(btrim(inactive_remark)) > 0))
);
CREATE INDEX products_search_name_idx ON products (lower(name));
CREATE INDEX products_status_created_idx ON products (is_active, created_at DESC);
CREATE TABLE product_images (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
 cloudinary_public_id text NOT NULL UNIQUE, image_url text NOT NULL, sort_order int NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_images_product_idx ON product_images(product_id,sort_order);
CREATE TABLE carts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE cart_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
 product_id uuid NOT NULL REFERENCES products(id), quantity int NOT NULL CHECK(quantity > 0),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(cart_id, product_id)
);
CREATE TABLE orders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_number text NOT NULL UNIQUE,
 user_id uuid NOT NULL REFERENCES users(id), delivery_address jsonb NOT NULL,
 status text NOT NULL DEFAULT 'INITIATED' CHECK(status IN ('INITIATED','CONFIRMED','READY_TRANSIT','SHIPPED','CLOSED','CANCELLED')),
 currency char(3) NOT NULL DEFAULT 'INR', subtotal numeric(12,2) NOT NULL CHECK(subtotal >= 0),
 total_amount numeric(12,2) NOT NULL CHECK(total_amount >= 0),
 cancellation_remark text, idempotency_key text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,idempotency_key),
 CONSTRAINT cancellation_remark_required CHECK(status <> 'CANCELLED' OR (cancellation_remark IS NOT NULL AND length(btrim(cancellation_remark)) > 0))
);
CREATE INDEX orders_recent_idx ON orders(created_at DESC);
CREATE INDEX orders_user_recent_idx ON orders(user_id,created_at DESC);
CREATE INDEX orders_status_recent_idx ON orders(status,created_at DESC);
CREATE TABLE order_items (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
 product_id uuid REFERENCES products(id) ON DELETE SET NULL,
 product_code_snapshot text NOT NULL, product_name_snapshot text NOT NULL,
 quantity int NOT NULL CHECK(quantity > 0), unit_price numeric(12,2) NOT NULL CHECK(unit_price >= 0),
 line_total numeric(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED
);
CREATE INDEX order_items_order_idx ON order_items(order_id);
CREATE TABLE order_status_history (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES orders(id),
 old_status text, new_status text NOT NULL, remark text, changed_by uuid REFERENCES users(id),
 changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX order_status_history_order_idx ON order_status_history(order_id,changed_at DESC);
CREATE TABLE payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES orders(id),
 amount numeric(12,2) NOT NULL CHECK(amount > 0), method text NOT NULL CHECK(method IN ('UPI','BANK_TRANSFER','CASH','OTHER')),
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','RECEIVED','REJECTED','REFUNDED')),
 reference_number text, received_at timestamptz, verified_by uuid REFERENCES users(id),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT received_at_required CHECK(status <> 'RECEIVED' OR received_at IS NOT NULL)
);
CREATE INDEX payments_received_idx ON payments(status,received_at DESC);
CREATE TABLE audit_logs (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor_user_id uuid REFERENCES users(id),
 action text NOT NULL, entity_type text NOT NULL, entity_id text,
 old_values jsonb, new_values jsonb, request_id text, ip_address inet,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type,entity_id,created_at DESC);
CREATE INDEX audit_logs_actor_idx ON audit_logs(actor_user_id,created_at DESC);
CREATE TABLE notification_outbox (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES orders(id),
 channel text NOT NULL CHECK(channel IN ('EMAIL','WHATSAPP')),
 recipient text NOT NULL, template_key text NOT NULL, payload jsonb NOT NULL,
 status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','PROCESSING','SENT','FAILED')),
 attempts int NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(),
 last_error text, sent_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(order_id,channel,template_key,recipient)
);
CREATE INDEX notification_outbox_pending_idx ON notification_outbox(status,next_attempt_at) WHERE status IN ('PENDING','FAILED');
CREATE TABLE auth_sessions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 refresh_token_hash text NOT NULL, expires_at timestamptz NOT NULL, revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_sessions_user_idx ON auth_sessions(user_id);
-- Enforce at most 20 active products, including under concurrent transactions.
CREATE OR REPLACE FUNCTION enforce_active_product_limit() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE active_count integer;
BEGIN
 IF NEW.is_active AND (TG_OP = 'INSERT' OR OLD.is_active IS DISTINCT FROM NEW.is_active) THEN
   PERFORM pg_advisory_xact_lock(41824,20);
   SELECT count(*) INTO active_count FROM products WHERE is_active;
   IF active_count >= 20 THEN RAISE EXCEPTION 'Maximum 20 active products allowed' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER products_active_limit BEFORE INSERT OR UPDATE OF is_active ON products
FOR EACH ROW EXECUTE FUNCTION enforce_active_product_limit();
CREATE OR REPLACE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER users_touch BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER addresses_touch BEFORE UPDATE ON user_addresses FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER products_touch BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER carts_touch BEFORE UPDATE ON carts FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER cart_items_touch BEFORE UPDATE ON cart_items FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER orders_touch BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
CREATE TRIGGER payments_touch BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
INSERT INTO schema_migrations(version) VALUES ('001_initial_schema');
COMMIT;
