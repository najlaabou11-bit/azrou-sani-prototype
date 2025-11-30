-- Migration: Create client_orders table
-- Description: Stores client orders with production and delivery status tracking
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS client_orders (
  id TEXT PRIMARY KEY,
  client TEXT NOT NULL,
  product_id TEXT NOT NULL REFERENCES finished_goods(id),
  quantity NUMERIC NOT NULL,
  amount NUMERIC NOT NULL,
  production_status TEXT NOT NULL CHECK (production_status IN ('Prêt', 'Production requise', 'N/A', 'En production', 'Livré')),
  raw_material_status TEXT NOT NULL CHECK (raw_material_status IN ('Suffisant', 'Insuffisant', 'N/A')),
  delivery_status TEXT NOT NULL CHECK (delivery_status IN ('En attente', 'Prête', 'Livrée')),
  driver TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_client_orders_product_id ON client_orders(product_id);
CREATE INDEX IF NOT EXISTS idx_client_orders_created_at ON client_orders(created_at);
CREATE INDEX IF NOT EXISTS idx_client_orders_production_status ON client_orders(production_status);
CREATE INDEX IF NOT EXISTS idx_client_orders_delivery_status ON client_orders(delivery_status);

-- Add comment to table
COMMENT ON TABLE client_orders IS 'Client orders with production and delivery status tracking';

-- Add comments to columns
COMMENT ON COLUMN client_orders.id IS 'Primary key, e.g., ORD001, ORD002';
COMMENT ON COLUMN client_orders.client IS 'Client name';
COMMENT ON COLUMN client_orders.product_id IS 'Foreign key to finished_goods.id';
COMMENT ON COLUMN client_orders.quantity IS 'Ordered quantity';
COMMENT ON COLUMN client_orders.amount IS 'Order amount in DH';
COMMENT ON COLUMN client_orders.production_status IS 'Production status: Prêt, Production requise, N/A, En production, Livré';
COMMENT ON COLUMN client_orders.raw_material_status IS 'Raw material availability: Suffisant, Insuffisant, N/A';
COMMENT ON COLUMN client_orders.delivery_status IS 'Delivery status: En attente, Prête, Livrée';
COMMENT ON COLUMN client_orders.driver IS 'Driver name (optional)';
COMMENT ON COLUMN client_orders.created_at IS 'Order creation timestamp';

