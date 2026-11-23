BEGIN;

-- Add GST and HSN columns to products table
ALTER TABLE products
ADD COLUMN IF NOT EXISTS gst_mode VARCHAR(20) NOT NULL DEFAULT 'GST_INCLUDED' CHECK (gst_mode IN ('GST_INCLUDED', 'GST_EXCLUDED')),
ADD COLUMN IF NOT EXISTS gst_percentage NUMERIC(5,2) NOT NULL DEFAULT 5.00 CHECK (gst_percentage >= 0 AND gst_percentage <= 100),
ADD COLUMN IF NOT EXISTS hsn_code VARCHAR(20) DEFAULT '1515';

-- Add GST and HSN snapshot columns to order_items table (nullable for historical safety)
ALTER TABLE order_items
ADD COLUMN IF NOT EXISTS gst_mode_snapshot VARCHAR(20),
ADD COLUMN IF NOT EXISTS gst_percentage_snapshot NUMERIC(5,2),
ADD COLUMN IF NOT EXISTS hsn_code_snapshot VARCHAR(20),
ADD COLUMN IF NOT EXISTS taxable_amount NUMERIC(12,2),
ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(12,2);

-- Add total taxable and GST columns to orders table (nullable for historical safety)
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS total_taxable_amount NUMERIC(12,2),
ADD COLUMN IF NOT EXISTS total_gst_amount NUMERIC(12,2);

INSERT INTO schema_migrations (version) VALUES ('007_stage8_gst_hsn') ON CONFLICT (version) DO NOTHING;

COMMIT;

