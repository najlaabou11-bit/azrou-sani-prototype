-- Migration: Create production_batches table
-- Description: Stores production batches for manufacturing finished goods from raw materials
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS production_batches (
  id TEXT PRIMARY KEY,
  order_id TEXT REFERENCES client_orders(id) ON DELETE SET NULL,
  product_id TEXT NOT NULL REFERENCES finished_goods(id) ON DELETE RESTRICT,
  planned_qty NUMERIC NOT NULL,
  casse NUMERIC DEFAULT 0,
  net_produced NUMERIC DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('en_cours', 'termine', 'annule')),
  raw_materials JSONB DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_production_batches_order_id ON production_batches(order_id);
CREATE INDEX IF NOT EXISTS idx_production_batches_status ON production_batches(status);
CREATE INDEX IF NOT EXISTS idx_production_batches_product_id ON production_batches(product_id);
CREATE INDEX IF NOT EXISTS idx_production_batches_created_at ON production_batches(created_at);

-- Add comments
COMMENT ON TABLE production_batches IS 'Production batches: tracks manufacturing of finished goods from raw materials';
COMMENT ON COLUMN production_batches.id IS 'Primary key, e.g., PRD-001, PRD-002';
COMMENT ON COLUMN production_batches.order_id IS 'Foreign key to client_orders.id (NULL for manual production)';
COMMENT ON COLUMN production_batches.product_id IS 'Foreign key to finished_goods.id';
COMMENT ON COLUMN production_batches.planned_qty IS 'Planned quantity to produce';
COMMENT ON COLUMN production_batches.casse IS 'Quantity of defective/broken items (default 0)';
COMMENT ON COLUMN production_batches.net_produced IS 'Net produced quantity: planned_qty - casse';
COMMENT ON COLUMN production_batches.status IS 'Batch status: en_cours (in production), termine (completed), annule (cancelled)';
COMMENT ON COLUMN production_batches.raw_materials IS 'JSONB array of raw materials used: [{id, name, quantity, unit}]';
COMMENT ON COLUMN production_batches.started_at IS 'Batch start timestamp (defaults to creation time)';
COMMENT ON COLUMN production_batches.completed_at IS 'Batch completion timestamp (NULL until completed)';
COMMENT ON COLUMN production_batches.created_at IS 'Batch creation timestamp';
COMMENT ON COLUMN production_batches.updated_at IS 'Last update timestamp';

