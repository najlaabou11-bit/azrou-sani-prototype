import { delay } from "./utils";
import { getBillingKpis, getCashKpis, getDirectionKpis } from "@/domain/queries";
import type { BillingKpis, CashKpis, DirectionKpis } from "@/domain/queries";

/**
 * Get billing KPIs report
 */
export async function getBillingReport(): Promise<BillingKpis> {
  await delay();
  return getBillingKpis();
}

/**
 * Get cash KPIs report
 */
export async function getCashReport(): Promise<CashKpis> {
  await delay();
  return getCashKpis();
}

/**
 * Get direction KPIs report
 */
export async function getDirectionReport(): Promise<DirectionKpis> {
  await delay();
  return getDirectionKpis();
}

/**
 * Get comprehensive dashboard report
 */
export async function getDashboardReport(): Promise<{
  billing: BillingKpis;
  cash: CashKpis;
  direction: DirectionKpis;
}> {
  await delay();
  const [billing, cash, direction] = await Promise.all([
    getBillingReport(),
    getCashReport(),
    getDirectionReport(),
  ]);
  return { billing, cash, direction };
}

/**
 * Get stock snapshot report
 */
export async function getStockSnapshotReport(): Promise<{
  finishedGoods: Array<{
    itemId: string;
    availableQty: number;
    allocatedQty: number;
    remainingQty: number;
  }>;
  rawMaterials: Array<{
    itemId: string;
    availableQty: number;
    allocatedQty: number;
    remainingQty: number;
    minThreshold?: number;
  }>;
}> {
  await delay();
  // Import directly to avoid dynamic import warning
  const { getFinishedGoodsStockSnapshot, getRawMaterialsStockSnapshot } = await import("@/domain/queries");
  return {
    finishedGoods: getFinishedGoodsStockSnapshot(),
    rawMaterials: getRawMaterialsStockSnapshot(),
  };
}

