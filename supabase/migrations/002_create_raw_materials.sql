-- Migration: Create raw_materials table
-- Description: Stores raw materials (Ciment, Sable, Gravier, Eau, Pétrel) with stock levels and minimum thresholds
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS raw_materials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  available_qty NUMERIC NOT NULL DEFAULT 0,
  allocated_qty NUMERIC NOT NULL DEFAULT 0,
  min_threshold NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for performance on updated_at queries
CREATE INDEX IF NOT EXISTS idx_raw_materials_updated_at ON raw_materials(updated_at);

-- Add comment to table
COMMENT ON TABLE raw_materials IS 'Stores raw materials (Ciment, Sable, Gravier, Eau, Pétrel) with stock levels and reorder thresholds';

-- Add comments to columns
COMMENT ON COLUMN raw_materials.id IS 'Primary key, e.g., RM001, RM002';
COMMENT ON COLUMN raw_materials.name IS 'Material name, e.g., Ciment, Sable';
COMMENT ON COLUMN raw_materials.unit IS 'Unit of measurement: kg, m3, L';
COMMENT ON COLUMN raw_materials.available_qty IS 'Physical stock currently in storage';
COMMENT ON COLUMN raw_materials.allocated_qty IS 'Amount reserved for production';
COMMENT ON COLUMN raw_materials.min_threshold IS 'Minimum stock level before reorder is required';
COMMENT ON COLUMN raw_materials.updated_at IS 'Last update timestamp';

