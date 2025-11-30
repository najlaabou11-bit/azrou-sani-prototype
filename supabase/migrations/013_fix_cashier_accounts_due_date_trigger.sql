-- Migration: Fix cashier_accounts due_date on INSERT
-- Description: Automatically set due_date to created_at + 30 days if NULL when inserting into cashier_accounts
-- Created: 2025-01-XX

-- Function to set due_date if NULL
CREATE OR REPLACE FUNCTION set_due_date()
RETURNS TRIGGER AS $$
BEGIN
  -- If due_date is NULL, set it to created_at + 30 days
  IF NEW.due_date IS NULL THEN
    IF NEW.created_at IS NOT NULL THEN
      NEW.due_date := NEW.created_at + INTERVAL '30 days';
    ELSE
      -- Fallback: use current timestamp if created_at is also NULL
      NEW.due_date := NOW() + INTERVAL '30 days';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: BEFORE INSERT on cashier_accounts
DROP TRIGGER IF EXISTS trg_set_due_date ON cashier_accounts;
CREATE TRIGGER trg_set_due_date
  BEFORE INSERT ON cashier_accounts
  FOR EACH ROW
  EXECUTE FUNCTION set_due_date();

