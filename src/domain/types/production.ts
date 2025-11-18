// Types for production pipeline logic

export interface ProductionBatch {
  id: string;
  clientOrderId?: string | null;
  productId: string;
  plannedQty: number;
  casse: number; // default 0
  netProduced: number; // plannedQty - casse
  status: "A_PRODUIRE" | "EN_PRODUCTION" | "TERMINEE" | "ANNULÉ";
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface FinishedStockUpdateResult {
  productId: string;
  addedQty: number;
  newAvailableQty: number;
}

