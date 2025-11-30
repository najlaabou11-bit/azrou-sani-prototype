-- Migration: Create billing_ready_supplier table
-- Description: Stores supplier orders ready for billing validation
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS billing_ready_supplier (
  id BIGSERIAL PRIMARY KEY,
  supplier_order_id TEXT NOT NULL,
  supplier_id TEXT,
  supplier_name TEXT NOT NULL,
  received_at TIMESTAMP WITH TIME ZONE,
  montant_brut NUMERIC NOT NULL,
  notes TEXT,
  validated BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Add validated column if it doesn't exist (for existing tables)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'billing_ready_supplier' 
    AND column_name = 'validated'
  ) THEN
    ALTER TABLE billing_ready_supplier 
    ADD COLUMN validated BOOLEAN NOT NULL DEFAULT false;
  END IF;
END $$;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_billing_ready_supplier_validated ON billing_ready_supplier(validated);
CREATE INDEX IF NOT EXISTS idx_billing_ready_supplier_created_at ON billing_ready_supplier(created_at);
CREATE INDEX IF NOT EXISTS idx_billing_ready_supplier_supplier_order_id ON billing_ready_supplier(supplier_order_id);

-- Add comments
COMMENT ON TABLE billing_ready_supplier IS 'Stores supplier orders ready for billing validation';
COMMENT ON COLUMN billing_ready_supplier.supplier_order_id IS 'Reference to supplier_orders.id';
COMMENT ON COLUMN billing_ready_supplier.supplier_id IS 'Reference to suppliers.id';
COMMENT ON COLUMN billing_ready_supplier.supplier_name IS 'Supplier company name';
COMMENT ON COLUMN billing_ready_supplier.received_at IS 'When the order was received';
COMMENT ON COLUMN billing_ready_supplier.montant_brut IS 'Gross amount in DH';
COMMENT ON COLUMN billing_ready_supplier.validated IS 'Whether the billing record has been validated';
COMMENT ON COLUMN billing_ready_supplier.created_at IS 'When the record was created';

