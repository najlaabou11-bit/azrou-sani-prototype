import { supabase } from "@/lib/supabase";
import { startOfMonth, endOfMonth } from "date-fns";

export async function loadCEOData(dateStart: string, dateEnd: string) {
  //
  // 1) Load logistics orders
  //
  const { data: clientOrders } = await supabase
    .from("client_orders")
    .select("*")
    .gte("created_at", dateStart)
    .lte("created_at", dateEnd);

  const { data: supplierOrders } = await supabase
    .from("supplier_orders")
    .select("*")
    .gte("created_at", dateStart)
    .lte("created_at", dateEnd);

  //
  // 2) Production batches (use created_at, not validated_at)
  //
  const { data: productionBatches } = await supabase
    .from("production_batches")
    .select("*")
    .gte("created_at", dateStart)
    .lte("created_at", dateEnd);

  //
  // 3) Stock levels (latest snapshots)
  // Note: Tables are raw_materials and finished_goods (not stock_*)
  //
  const { data: stockRM } = await supabase
    .from("raw_materials")
    .select("*");

  const { data: stockFG } = await supabase
    .from("finished_goods")
    .select("*");

  //
  // 4) Invoices
  //
  const { data: allInvoices } = await supabase
    .from("invoices")
    .select("*");

  // Filter invoices by date (using validated_at or created_at)
  const getInvoiceDate = (inv: any) => {
    const dateStr = inv.validated_at || inv.created_at;
    return dateStr ? new Date(dateStr) : null;
  };

  const invoices = (allInvoices || []).filter((inv) => {
    const date = getInvoiceDate(inv);
    return date && date >= new Date(dateStart) && date <= new Date(dateEnd);
  });

  const clientInvoices = invoices.filter((i) => i.source_type === "client");
  const supplierInvoices = invoices.filter((i) => i.source_type === "supplier");

  //
  // 5) Payments
  //
  const { data: payments } = await supabase
    .from("payments")
    .select("*")
    .gte("paid_at", dateStart)
    .lte("paid_at", dateEnd);

  //
  // 6) Cashier accounts (to get remaining amounts for invoices)
  //
  const { data: cashierAccounts } = await supabase
    .from("cashier_accounts")
    .select("*");

  // Enrich invoices with remaining amounts from cashier_accounts
  const enrichedClientInvoices = clientInvoices.map((inv) => {
    const account = cashierAccounts?.find((ca) => ca.invoice_id === inv.id);
    return {
      ...inv,
      remaining: account ? Number(account.remaining || 0) : Number(inv.montant_brut || 0),
      due_date: inv.due_date || account?.due_date || null,
    };
  });

  const enrichedSupplierInvoices = supplierInvoices.map((inv) => {
    const account = cashierAccounts?.find((ca) => ca.invoice_id === inv.id);
    return {
      ...inv,
      remaining: account ? Number(account.remaining || 0) : Number(inv.montant_brut || 0),
      due_date: inv.due_date || account?.due_date || null,
    };
  });

  return {
    clientOrders: clientOrders || [],
    supplierOrders: supplierOrders || [],
    productionBatches: productionBatches || [],
    stockRM: stockRM || [],
    stockFG: stockFG || [],
    invoices: invoices || [],
    clientInvoices: enrichedClientInvoices,
    supplierInvoices: enrichedSupplierInvoices,
    payments: payments || [],
  };
}

