-- Migration: Create finished_goods table
-- Description: Stores finished products with stock levels (available and allocated quantities)
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS finished_goods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  available_qty NUMERIC NOT NULL DEFAULT 0,
  allocated_qty NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for performance on updated_at queries
CREATE INDEX IF NOT EXISTS idx_finished_goods_updated_at ON finished_goods(updated_at);

-- Add comment to table
COMMENT ON TABLE finished_goods IS 'Stores finished products (Hourdi, Béton, Poutrelle, Brique) with stock levels';

-- Add comments to columns
COMMENT ON COLUMN finished_goods.id IS 'Primary key, e.g., FP001, FP002';
COMMENT ON COLUMN finished_goods.name IS 'Product name, e.g., Hourdi, Béton';
COMMENT ON COLUMN finished_goods.unit IS 'Unit of measurement: piece, m3, poutrelle';
COMMENT ON COLUMN finished_goods.available_qty IS 'Physical stock currently in storage';
COMMENT ON COLUMN finished_goods.allocated_qty IS 'Amount reserved for pending orders';
COMMENT ON COLUMN finished_goods.updated_at IS 'Last update timestamp';

