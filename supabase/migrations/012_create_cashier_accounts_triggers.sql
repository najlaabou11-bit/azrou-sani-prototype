-- Migration: Create triggers for cashier_accounts status updates
-- Description: Automatically updates cashier_accounts status when payments are inserted or updated
-- Created: 2025-01-XX

-- Function to create cashier_account from invoice
CREATE OR REPLACE FUNCTION create_cashier_account_from_invoice()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO cashier_accounts (
    invoice_id,
    source_type,
    source_id,
    name,
    total_amount,
    total_paid,
    remaining,
    status,
    due_date
  )
  VALUES (
    NEW.id,
    NEW.source_type,
    NEW.source_id,
    NEW.name,
    NEW.montant_brut,
    0,
    NEW.montant_brut,
    'unpaid',
    NEW.due_date
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for AFTER INSERT on invoices
DROP TRIGGER IF EXISTS trigger_create_cashier_account_on_invoice_insert ON invoices;
CREATE TRIGGER trigger_create_cashier_account_on_invoice_insert
  AFTER INSERT ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION create_cashier_account_from_invoice();

-- Function to update cashier_accounts status
CREATE OR REPLACE FUNCTION update_cashier_account_status()
RETURNS TRIGGER AS $$
DECLARE
  v_total_paid NUMERIC;
  v_remaining NUMERIC;
BEGIN
  -- Calculate total paid
  SELECT COALESCE(SUM(amount), 0) INTO v_total_paid
  FROM payments
  WHERE payments.invoice_id = NEW.invoice_id;
  
  -- Calculate remaining
  SELECT (total_amount - v_total_paid) INTO v_remaining
  FROM cashier_accounts
  WHERE invoice_id = NEW.invoice_id;
  
  -- Update cashier_accounts with status calculation
  UPDATE cashier_accounts ca
  SET
    total_paid = v_total_paid,
    remaining = v_remaining,
    status = (
      SELECT
        CASE
          WHEN v_remaining < 0 THEN 'overpaid'
          WHEN v_remaining = 0 THEN 'paid'
          WHEN invoices.due_date IS NOT NULL AND now() > invoices.due_date AND v_remaining > 0 THEN 'late'
          WHEN v_total_paid = 0 THEN 'unpaid'
          ELSE 'partial'
        END
      FROM invoices
      WHERE invoices.id = NEW.invoice_id
    ),
    updated_at = NOW()
  WHERE ca.invoice_id = NEW.invoice_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for AFTER INSERT on payments
DROP TRIGGER IF EXISTS trigger_update_cashier_account_on_payment_insert ON payments;
CREATE TRIGGER trigger_update_cashier_account_on_payment_insert
  AFTER INSERT ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_cashier_account_status();

-- Trigger for AFTER UPDATE on payments
DROP TRIGGER IF EXISTS trigger_update_cashier_account_on_payment_update ON payments;
CREATE TRIGGER trigger_update_cashier_account_on_payment_update
  AFTER UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_cashier_account_status();

