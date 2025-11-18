import { StockLevel } from "./models";

// Stock levels matching Inventory page data
// This is the central stock data that gets updated by services
export const stockLevels: StockLevel[] = [
  // Raw materials
  {
    itemId: "RM001", // Ciment
    itemType: "raw",
    availableQty: 2500,
    allocatedQty: 1500,
    minThreshold: 500,
  },
  {
    itemId: "RM002", // Sable
    itemType: "raw",
    availableQty: 15,
    allocatedQty: 8,
    minThreshold: 5,
  },
  {
    itemId: "RM003", // Gravier
    itemType: "raw",
    availableQty: 12,
    allocatedQty: 6,
    minThreshold: 5,
  },
  {
    itemId: "RM004", // Eau
    itemType: "raw",
    availableQty: 5000,
    allocatedQty: 2000,
    minThreshold: 1000,
  },
  {
    itemId: "RM005", // Pétrel
    itemType: "raw",
    availableQty: 200,
    allocatedQty: 150,
    minThreshold: 100,
  },
  // Finished products
  {
    itemId: "FP001", // Hourdi
    itemType: "finished",
    availableQty: 850,
    allocatedQty: 200,
  },
  {
    itemId: "FP002", // Béton
    itemType: "finished",
    availableQty: 25,
    allocatedQty: 10,
  },
  {
    itemId: "FP003", // Poutrelle
    itemType: "finished",
    availableQty: 120,
    allocatedQty: 40,
  },
  {
    itemId: "FP004", // Brique
    itemType: "finished",
    availableQty: 3500,
    allocatedQty: 1200,
  },
];

