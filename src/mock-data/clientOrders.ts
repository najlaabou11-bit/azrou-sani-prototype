import { ClientOrder } from "@/domain/models";

// Client orders EXACTLY as shown in Logistics page (ClientOrdersTable)
export const clientOrders: ClientOrder[] = [
  {
    id: "ORD001",
    clientName: "Construction Maroc Ltd",
    productId: "FP001", // Cement Bags - mapping to Hourdi for now (will need product mapping)
    quantity: 500,
    amountDh: 47500,
    productionStatus: "N/A",
    rawMaterialStatus: "Suffisant",
    deliveryStatus: "Prête",
    driverName: "Ibrahim Hassan",
  },
  {
    id: "ORD002",
    clientName: "Bâtiment Plus",
    productId: "FP002", // Concrete Blocks - mapping to Béton
    quantity: 2000,
    amountDh: 16000,
    productionStatus: "Production requise",
    rawMaterialStatus: "Insuffisant",
    deliveryStatus: "En attente",
  },
  {
    id: "ORD003",
    clientName: "Projet Grand Atlas",
    productId: "FP001", // Sand (Bulk) - mapping to Hourdi for now
    quantity: 50,
    amountDh: 7500,
    productionStatus: "N/A",
    rawMaterialStatus: "Suffisant",
    deliveryStatus: "Livrée",
  },
  {
    id: "ORD004",
    clientName: "Client Example",
    productId: "FP001", // Hourdi
    quantity: 120,
    amountDh: 12000,
    productionStatus: "Production requise",
    rawMaterialStatus: "Suffisant",
    deliveryStatus: "En attente",
  },
];

