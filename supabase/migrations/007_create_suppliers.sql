-- Migration: Create suppliers table
-- Description: Stores supplier information for raw material orders
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name);
CREATE INDEX IF NOT EXISTS idx_suppliers_created_at ON suppliers(created_at);

-- Add comments
COMMENT ON TABLE suppliers IS 'Stores supplier information for raw material procurement';
COMMENT ON COLUMN suppliers.id IS 'Primary key, e.g., SUP001, SUP002';
COMMENT ON COLUMN suppliers.name IS 'Supplier company name';
COMMENT ON COLUMN suppliers.contact_name IS 'Primary contact person name';
COMMENT ON COLUMN suppliers.email IS 'Contact email';
COMMENT ON COLUMN suppliers.phone IS 'Contact phone number';
COMMENT ON COLUMN suppliers.address IS 'Supplier address';

-- Seed initial suppliers
INSERT INTO suppliers (id, name, contact_name, email, phone) VALUES
  ('SUP001', 'Cimenterie Atlas', 'Mohamed Benali', 'contact@cimenterie-atlas.ma', '+212 6XX XXX XXX'),
  ('SUP002', 'Sablière du Nord', 'Hassan Alami', 'info@sablieredunord.ma', '+212 6XX XXX XXX'),
  ('SUP003', 'Carrière Maroc', 'Fatima Idrissi', 'contact@carrieremaroc.ma', '+212 6XX XXX XXX')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  contact_name = EXCLUDED.contact_name,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  updated_at = NOW();

