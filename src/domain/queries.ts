import { StockLevel } from "./models";
import { stockLevels } from "@/mock-data/stock";
import { invoices, payments } from "@/mock-data/billing";
import { cashMovements } from "@/mock-data/cash";
import { clientOrders } from "@/mock-data/clientOrders";

// Stock snapshot queries
export interface StockSnapshot {
  itemId: string;
  availableQty: number;
  allocatedQty: number;
  remainingQty: number;
  minThreshold?: number;
}

export function getFinishedGoodsStockSnapshot(): StockSnapshot[] {
  return stockLevels
    .filter((stock) => stock.itemType === "finished")
    .map((stock) => ({
      itemId: stock.itemId,
      availableQty: stock.availableQty,
      allocatedQty: stock.allocatedQty,
      remainingQty: stock.availableQty - stock.allocatedQty,
      minThreshold: stock.minThreshold,
    }));
}

export function getRawMaterialsStockSnapshot(): StockSnapshot[] {
  return stockLevels
    .filter((stock) => stock.itemType === "raw")
    .map((stock) => ({
      itemId: stock.itemId,
      availableQty: stock.availableQty,
      allocatedQty: stock.allocatedQty,
      remainingQty: stock.availableQty - stock.allocatedQty,
      minThreshold: stock.minThreshold,
    }));
}

// Billing KPIs
export interface BillingKpis {
  totalBilledThisMonth: number;
  totalCollectedThisMonth: number;
  overdueInvoicesCount: number;
}

export function getBillingKpis(): BillingKpis {
  const currentMonth = "2025-11";
  
  // Total billed this month (all invoices from current month)
  const totalBilledThisMonth = invoices
    .filter((inv) => inv.date.startsWith(currentMonth))
    .reduce((sum, inv) => sum + inv.amountTtc, 0);

  // Total collected this month (payments from current month)
  const totalCollectedThisMonth = payments
    .filter((pay) => pay.date.startsWith(currentMonth))
    .reduce((sum, pay) => sum + pay.amount, 0);

  // Overdue invoices (status "En retard" or due date passed)
  const today = new Date("2025-11-30");
  const overdueInvoicesCount = invoices.filter((inv) => {
    if (inv.status === "En retard") return true;
    const dueDate = new Date(inv.dueDate);
    return dueDate < today && inv.status !== "Payée" && inv.status !== "Annulée";
  }).length;

  return {
    totalBilledThisMonth,
    totalCollectedThisMonth,
    overdueInvoicesCount,
  };
}

// Cash KPIs
export interface CashKpis {
  cashBalanceToday: number;
  totalEntriesToday: number;
  totalExitsToday: number;
}

export function getCashKpis(): CashKpis {
  const today = "2025-11-30";
  
  const todayMovements = cashMovements.filter((mov) => mov.date.startsWith(today));
  
  const totalEntriesToday = todayMovements
    .filter((mov) => mov.type === "ENTREE")
    .reduce((sum, mov) => sum + mov.amount, 0);
  
  const totalExitsToday = todayMovements
    .filter((mov) => mov.type === "SORTIE")
    .reduce((sum, mov) => sum + mov.amount, 0);
  
  // Starting balance (125,000 DH as shown in Cashier page)
  const startingBalance = 125000;
  const cashBalanceToday = startingBalance + totalEntriesToday - totalExitsToday;

  return {
    cashBalanceToday,
    totalEntriesToday,
    totalExitsToday,
  };
}

// Direction KPIs
export interface DirectionKpis {
  monthlyRevenue: number;
  estimatedGrossMargin: number;
  activeOrders: number;
  latePayingClients: number;
}

export function getDirectionKpis(): DirectionKpis {
  const currentMonth = "2025-11";
  
  // Monthly revenue (from invoices)
  const monthlyRevenue = invoices
    .filter((inv) => inv.date.startsWith(currentMonth))
    .reduce((sum, inv) => sum + inv.amountTtc, 0);

  // Estimated gross margin (fake formula: 40% of revenue)
  const estimatedGrossMargin = monthlyRevenue * 0.4;

  // Active orders (orders not delivered)
  const activeOrders = clientOrders.filter(
    (order) => order.deliveryStatus !== "Livrée"
  ).length;

  // Late paying clients (clients with overdue invoices)
  const today = new Date("2025-11-30");
  const overdueInvoices = invoices.filter((inv) => {
    if (inv.status === "En retard") return true;
    const dueDate = new Date(inv.dueDate);
    return dueDate < today && inv.status !== "Payée" && inv.status !== "Annulée";
  });
  
  const latePayingClients = new Set(overdueInvoices.map((inv) => inv.clientName)).size;

  return {
    monthlyRevenue,
    estimatedGrossMargin,
    activeOrders,
    latePayingClients,
  };
}

