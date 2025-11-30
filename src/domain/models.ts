// Domain type definitions for Azrou Sani MIS

export type RawMaterialUnit = "kg" | "m3" | "L";
export type FinishedProductUnit = "piece" | "m3" | "poutrelle";

export interface RawMaterial {
  id: string;
  name: string;
  unit: RawMaterialUnit;
}

export interface FinishedProduct {
  id: string;
  name: string;
  unit: FinishedProductUnit;
}

export interface ProductionFormula {
  productId: string;
  cementKgPerUnit: number;
  sandM3PerUnit: number;
  gravelM3PerUnit: number;
  waterLPerUnit: number;
  petrolLPerUnit: number;
}

export interface StockLevel {
  itemId: string;
  itemType: "raw" | "finished";
  availableQty: number;
  allocatedQty: number;
  minThreshold?: number;
}

export interface ClientOrder {
  id: string;
  clientName: string;
  productId: string;
  quantity: number;
  amount: number;
  productionStatus: "N/A" | "Production requise" | "En production" | "Prêt" | "Terminé" | "Livré";
  rawMaterialStatus: "Suffisant" | "Insuffisant" | "N/A";
  deliveryStatus: "En attente" | "Prête" | "Prêt pour la livraison" | "En cours de livraison" | "Livrée";
  driverName?: string;
}

export interface ProductionRequest {
  id: string;
  clientOrderId: string;
  productId: string;
  missingQty: number;
  rawMaterialsAllocated: boolean;
  status: "A_PRODUIRE" | "EN_PRODUCTION" | "TERMINEE";
}

export interface Invoice {
  id: string;
  clientName: string;
  date: string;
  dueDate: string;
  amountHt: number;
  tva: number;
  amountTtc: number;
  status: "Brouillon" | "Envoyée" | "Partiellement payée" | "Payée" | "En retard" | "Annulée";
}

export interface Payment {
  id: string;
  date: string;
  clientName: string;
  method: string;
  amount: number;
  invoiceId: string;
  statusIntegrationCaisse: "Enregistré" | "À intégrer";
}

export interface CashMovement {
  id: string;
  date: string;
  type: "ENTREE" | "SORTIE";
  source: string;
  description: string;
  amount: number;
  paymentMethod: string;
  link: string;
  justificatif: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "Logistique" | "Inventaire" | "Facturation" | "Caisse" | "Direction" | "Admin";
  active: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface SupplierOrder {
  id: string;
  supplierId: string;
  rawMaterialId: string;
  quantityOrdered: number;
  unitPrice: number;
  expectedDeliveryDate?: string;
  statusLivraison: "En attente" | "Livré";
  statusQuality: "En attente" | "Validé" | "Rejeté";
  defectiveQuantity: number;
  netReceived: number;
  createdAt: string;
  updatedAt: string;
}

