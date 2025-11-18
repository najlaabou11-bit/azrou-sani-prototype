import { ProductionRequest } from "@/domain/models";

// Production requests matching Inventory Production tab "À produire" section
export const productionRequests: ProductionRequest[] = [
  {
    id: "PR001",
    clientOrderId: "ORD004",
    productId: "FP001", // Hourdi
    missingQty: 120,
    rawMaterialsAllocated: true,
    status: "A_PRODUIRE",
  },
  {
    id: "PR002",
    clientOrderId: "ORD007",
    productId: "FP002", // Béton
    missingQty: 5, // 5 m³
    rawMaterialsAllocated: true,
    status: "A_PRODUIRE",
  },
  {
    id: "PR003",
    clientOrderId: "ORD010",
    productId: "FP002", // Béton
    missingQty: 8, // 8 m³
    rawMaterialsAllocated: true,
    status: "A_PRODUIRE",
  },
  {
    id: "PR004",
    clientOrderId: "ORD012",
    productId: "FP003", // Poutrelle
    missingQty: 150,
    rawMaterialsAllocated: true,
    status: "A_PRODUIRE",
  },
];

