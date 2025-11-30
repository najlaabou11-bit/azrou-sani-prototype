-- Migration: Create allocation_logs table
-- Description: Audit trail for raw material allocations during order creation (for debugging and rollback tracking)
-- Created: 2025-01-XX

CREATE TABLE IF NOT EXISTS allocation_logs (
  id BIGSERIAL PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES client_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES finished_goods(id),
  production_needed NUMERIC NOT NULL,
  allocations JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
  reason TEXT,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_allocation_logs_order_id ON allocation_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_allocation_logs_timestamp ON allocation_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_allocation_logs_status ON allocation_logs(status);
CREATE INDEX IF NOT EXISTS idx_allocation_logs_product_id ON allocation_logs(product_id);

-- Add comment to table
COMMENT ON TABLE allocation_logs IS 'Audit trail for raw material allocations: tracks successful and failed allocation attempts';

-- Add comments to columns
COMMENT ON COLUMN allocation_logs.id IS 'Auto-incrementing primary key';
COMMENT ON COLUMN allocation_logs.order_id IS 'Foreign key to client_orders.id';
COMMENT ON COLUMN allocation_logs.product_id IS 'Foreign key to finished_goods.id';
COMMENT ON COLUMN allocation_logs.production_needed IS 'Quantity of finished product that needed to be produced';
COMMENT ON COLUMN allocation_logs.allocations IS 'JSONB array of allocated materials: [{materialId, materialName, allocatedAmount, rmAvailable, rmAllocated, rmRemaining}]';
COMMENT ON COLUMN allocation_logs.status IS 'Allocation status: success or failed';
COMMENT ON COLUMN allocation_logs.reason IS 'Failure reason if status is failed';
COMMENT ON COLUMN allocation_logs.timestamp IS 'Allocation attempt timestamp';

