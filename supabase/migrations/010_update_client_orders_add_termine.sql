-- Migration: Update client_orders table to allow "Terminé" production status
-- Description: Adds "Terminé" to production_status CHECK constraint for completed production batches
-- Created: 2025-01-XX

-- Drop the existing constraint
ALTER TABLE client_orders DROP CONSTRAINT IF EXISTS client_orders_production_status_check;

-- Add new constraint with "Terminé" included
ALTER TABLE client_orders 
ADD CONSTRAINT client_orders_production_status_check 
CHECK (production_status IN ('Prêt', 'Production requise', 'N/A', 'En production', 'Terminé', 'Livré'));

-- Update comment
COMMENT ON COLUMN client_orders.production_status IS 'Production status: Prêt, Production requise, N/A, En production, Terminé, Livré';

