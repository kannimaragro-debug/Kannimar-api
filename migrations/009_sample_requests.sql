-- ==============================================================================
-- KANNIMAR AGRO PROCESSING - SAMPLE REQUESTS & AUDIT TRAIL SCHEMA
-- Target: Neon PostgreSQL
-- Migration: 009_sample_requests.sql
-- ==============================================================================

-- 1. Master Categories Table
CREATE TABLE IF NOT EXISTS sample_categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed authoritative categories
INSERT INTO sample_categories (id, name, slug, display_order, is_active)
VALUES
    ('cat-1', 'Leafy & Cruciferous Greens', 'leafy-cruciferous-greens', 1, true),
    ('cat-2', 'Roots & Tubers', 'roots-tubers', 2, true),
    ('cat-3', 'Savory, Alliums & Umami Bases', 'savory-alliums-umami-bases', 3, true),
    ('cat-4', 'Tropical & Berry Fruit Powders', 'tropical-berry-fruit-powders', 4, true),
    ('cat-5', 'Kannimar Spices', 'kannimar-spices', 5, true)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    display_order = EXCLUDED.display_order;

-- 2. Sample Requests Table
CREATE TABLE IF NOT EXISTS sample_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_number VARCHAR(32) NOT NULL UNIQUE,
    customer_name VARCHAR(150) NOT NULL,
    company_name VARCHAR(150),
    email VARCHAR(150) NOT NULL,
    normalized_email VARCHAR(150) NOT NULL,
    mobile VARCHAR(50) NOT NULL,
    normalized_mobile VARCHAR(25) NOT NULL,
    category_id VARCHAR(50) NOT NULL REFERENCES sample_categories(id) ON UPDATE CASCADE,
    category_name_snapshot VARCHAR(150) NOT NULL,
    product_name VARCHAR(255),
    quantity VARCHAR(50) DEFAULT '250g',
    quantity_unit VARCHAR(50) DEFAULT 'Grams',
    intended_application TEXT,
    address TEXT,
    country VARCHAR(80) DEFAULT 'India',
    state VARCHAR(80),
    city VARCHAR(80),
    message TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    rejection_reason TEXT,
    admin_remarks TEXT,
    accepted_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    rejected_at TIMESTAMPTZ,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_by_admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_sample_requests_status CHECK (status IN ('OPEN', 'ACCEPTED', 'CLOSED', 'REJECTED'))
);

-- Independent Unique Indexes for Strict Category-level Duplicate Prevention
CREATE UNIQUE INDEX IF NOT EXISTS idx_sample_requests_cat_mobile 
    ON sample_requests (category_id, normalized_mobile);

CREATE UNIQUE INDEX IF NOT EXISTS idx_sample_requests_cat_email 
    ON sample_requests (category_id, normalized_email);

-- Query Optimization Indexes
CREATE INDEX IF NOT EXISTS idx_sample_requests_created_at_desc 
    ON sample_requests (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_sample_requests_status 
    ON sample_requests (status);

CREATE INDEX IF NOT EXISTS idx_sample_requests_category_id 
    ON sample_requests (category_id);

CREATE INDEX IF NOT EXISTS idx_sample_requests_customer_name_lower 
    ON sample_requests (lower(customer_name));

CREATE INDEX IF NOT EXISTS idx_sample_requests_email_lower 
    ON sample_requests (lower(email));

CREATE INDEX IF NOT EXISTS idx_sample_requests_mobile 
    ON sample_requests (mobile);

-- 3. Status Audit History Table
CREATE TABLE IF NOT EXISTS sample_request_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sample_request_id UUID NOT NULL REFERENCES sample_requests(id) ON DELETE CASCADE,
    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    remarks TEXT,
    changed_by_admin_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_status_history_new_status CHECK (new_status IN ('OPEN', 'ACCEPTED', 'CLOSED', 'REJECTED'))
);

CREATE INDEX IF NOT EXISTS idx_sample_request_history_request_id 
    ON sample_request_status_history (sample_request_id, created_at ASC);

