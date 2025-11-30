-- Migration: Create supplier_orders table
-- Description: Stores supplier orders for raw materials procurement
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS supplier_orders (
  id TEXT PRIMARY KEY,
  supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
  raw_material_id TEXT NOT NULL REFERENCES raw_materials(id) ON DELETE RESTRICT,
  quantity_ordered NUMERIC NOT NULL,
  unit_price NUMERIC NOT NULL,
  expected_delivery_date DATE,
  status_livraison TEXT NOT NULL DEFAULT 'En attente' CHECK (status_livraison IN ('En attente', 'Livré')),
  status_quality TEXT NOT NULL DEFAULT 'En attente' CHECK (status_quality IN ('En attente', 'Validé', 'Rejeté')),
  defective_quantity NUMERIC DEFAULT 0,
  net_received NUMERIC DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_supplier_orders_supplier_id ON supplier_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_supplier_orders_raw_material_id ON supplier_orders(raw_material_id);
CREATE INDEX IF NOT EXISTS idx_supplier_orders_status_livraison ON supplier_orders(status_livraison);
CREATE INDEX IF NOT EXISTS idx_supplier_orders_status_quality ON supplier_orders(status_quality);
CREATE INDEX IF NOT EXISTS idx_supplier_orders_created_at ON supplier_orders(created_at);

-- Add comments
COMMENT ON TABLE supplier_orders IS 'Stores supplier orders for raw materials with delivery and quality status tracking';
COMMENT ON COLUMN supplier_orders.id IS 'Primary key, e.g., SO001, SO002';
COMMENT ON COLUMN supplier_orders.supplier_id IS 'Foreign key to suppliers.id';
COMMENT ON COLUMN supplier_orders.raw_material_id IS 'Foreign key to raw_materials.id';
COMMENT ON COLUMN supplier_orders.quantity_ordered IS 'Quantity ordered from supplier';
COMMENT ON COLUMN supplier_orders.unit_price IS 'Price per unit in DH';
COMMENT ON COLUMN supplier_orders.expected_delivery_date IS 'Expected delivery date';
COMMENT ON COLUMN supplier_orders.status_livraison IS 'Delivery status: En attente, Livré';
COMMENT ON COLUMN supplier_orders.status_quality IS 'Quality inspection status: En attente, Validé, Rejeté';
COMMENT ON COLUMN supplier_orders.defective_quantity IS 'Quantity of defective items found during quality check';
COMMENT ON COLUMN supplier_orders.net_received IS 'Net quantity received after quality check (quantity_ordered - defective_quantity)';

