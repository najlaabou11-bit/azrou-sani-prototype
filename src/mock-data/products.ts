import { FinishedProduct, ProductionFormula } from "@/domain/models";

// Finished products
export const finishedProducts: FinishedProduct[] = [
  { id: "FP001", name: "Hourdi", unit: "piece" },
  { id: "FP002", name: "Béton", unit: "m3" },
  { id: "FP003", name: "Poutrelle", unit: "poutrelle" },
  { id: "FP004", name: "Brique", unit: "piece" },
];

// Production formulas - EXACTLY matching Logistics "Formules de Production" page
export const productionFormulas: ProductionFormula[] = [
  {
    productId: "FP001", // Hourdi
    cementKgPerUnit: 6,
    sandM3PerUnit: 0.010,
    gravelM3PerUnit: 0.015,
    waterLPerUnit: 3,
    petrolLPerUnit: 0.02,
  },
  {
    productId: "FP002", // Béton
    cementKgPerUnit: 320,
    sandM3PerUnit: 0.50,
    gravelM3PerUnit: 0.70,
    waterLPerUnit: 180,
    petrolLPerUnit: 0.10,
  },
  {
    productId: "FP003", // Poutrelle
    cementKgPerUnit: 25,
    sandM3PerUnit: 0.035,
    gravelM3PerUnit: 0.050,
    waterLPerUnit: 15,
    petrolLPerUnit: 0.05,
  },
  {
    productId: "FP004", // Brique
    cementKgPerUnit: 3,
    sandM3PerUnit: 0.006,
    gravelM3PerUnit: 0.008,
    waterLPerUnit: 2,
    petrolLPerUnit: 0.015,
  },
];

