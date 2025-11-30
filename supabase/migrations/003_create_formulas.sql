-- Migration: Create formulas table
-- Description: Stores production formulas linking finished goods to raw material requirements per unit
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS formulas (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES finished_goods(id) ON DELETE CASCADE,
  cement NUMERIC NOT NULL DEFAULT 0,
  sand NUMERIC NOT NULL DEFAULT 0,
  gravel NUMERIC NOT NULL DEFAULT 0,
  water NUMERIC NOT NULL DEFAULT 0,
  petrel NUMERIC NOT NULL DEFAULT 0,
  UNIQUE(product_id)
);

-- Index for performance on product_id lookups
CREATE INDEX IF NOT EXISTS idx_formulas_product_id ON formulas(product_id);

-- Add comment to table
COMMENT ON TABLE formulas IS 'Production formulas: raw material requirements per unit of finished product';

-- Add comments to columns
COMMENT ON COLUMN formulas.id IS 'Primary key, e.g., FORMULA-001';
COMMENT ON COLUMN formulas.product_id IS 'Foreign key to finished_goods.id';
COMMENT ON COLUMN formulas.cement IS 'Cement required per unit (kg)';
COMMENT ON COLUMN formulas.sand IS 'Sand required per unit (m³)';
COMMENT ON COLUMN formulas.gravel IS 'Gravel required per unit (m³)';
COMMENT ON COLUMN formulas.water IS 'Water required per unit (L)';
COMMENT ON COLUMN formulas.petrel IS 'Petrel required per unit (L)';

