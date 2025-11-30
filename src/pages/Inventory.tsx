import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus } from "lucide-react";
import { stockStore } from "@/state/stockStore";
import { materialsStore } from "@/state/materialsStore";
import { productsStore } from "@/state/productsStore";
import { productionStore } from "@/state/productionStore";
import { orderStore } from "@/state/orderStore";
import { supplierOrderStore } from "@/state/supplierOrderStore";
import { useStore } from "@/state/hooks";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
// Using stores instead of direct domain imports
import { createProductionForOrder } from "@/domain/usecases/createProductionForOrder";
import { launchProduction, validateProduction } from "@/domain/usecases/productionUsecases";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import QualityInspectionModal from "@/components/modals/QualityInspectionModal";

function parseOrderTimestamp(orderId: string) {
  // orderId format: ORD-<timestamp>-<random>
  const parts = orderId.split("-");
  return Number(parts[1]) || 0;
}

function buildPerOrderMissingMap(orders: any[], stockLevels: any[]) {
  const map = new Map();
  if (!orders || orders.length === 0) return map;

  // Group orders by product
  const ordersByProduct: Record<string, any[]> = {};
  for (const order of orders) {
    if (!ordersByProduct[order.productId]) {
      ordersByProduct[order.productId] = [];
    }
    ordersByProduct[order.productId].push(order);
  }

  // Process each product group separately
  for (const productId of Object.keys(ordersByProduct)) {
    const productOrders = ordersByProduct[productId];
    
    // sort orders by timestamp extracted from order.id
    const sorted = [...productOrders].sort(
      (a, b) => parseOrderTimestamp(a.id) - parseOrderTimestamp(b.id)
    );

    // find finished goods stock row for this product
    const fg = stockLevels.find(
      (s) => s.itemType === "finished" && s.itemId === productId
    );
    if (!fg) continue;

    let available = fg.availableQty;

    for (const order of sorted) {
      const before = available;
      const missing = order.quantity > before ? order.quantity - before : 0;
      map.set(order.id, missing);
      available = before - order.quantity;
      if (available < 0) available = 0;
    }
  }

  return map;
}

const Inventory = () => {
  const [activeTab, setActiveTab] = useState("raw-materials");
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(null);
  const [casseValue, setCasseValue] = useState("");
  const [validateDialogOpen, setValidateDialogOpen] = useState(false);
  const [qualityModalOpen, setQualityModalOpen] = useState(false);
  const [selectedQualityOrderId, setSelectedQualityOrderId] = useState<string | null>(null);
  
  const stockState = useStore(stockStore);
  const materialsState = useStore(materialsStore);
  const productsState = useStore(productsStore);
  const productionState = useStore(productionStore);
  const orderState = useStore(orderStore);

  useEffect(() => {
    // Load data on mount
    stockStore.loadStockLevels();
    materialsStore.loadMaterials();
    productsStore.loadProducts();
    productionStore.loadRequests();
    productionStore.loadBatches();
    orderStore.loadOrders();
    supplierOrderStore.loadOrders();
    supplierOrderStore.loadSuppliers();
  }, []);

  // Raw materials stock with names
  const rawMaterialsStock = (stockState.stockLevels || [])
    .filter((s) => s.itemType === "raw")
    .map((stock) => {
      const material = (materialsState.materials || []).find((m) => m.id === stock.itemId);
      // Calculate remaining quantity: available_quantity - allocated_quantity
      const remaining = stock.availableQty - stock.allocatedQty;
      const threshold = stock.minThreshold || 0;
      // Status rules for raw materials:
      // - If remaining > threshold → "Stock bon"
      // - If 0 < remaining <= threshold → "Faible"
      // - If remaining <= 0 → "Achat requis"
      let status: string;
      if (remaining <= 0) {
        status = "Achat requis";
      } else if (remaining > 0 && remaining <= threshold) {
        status = "Faible";
      } else {
        status = "Stock bon";
      }

      return {
        name: material?.name || stock.itemId,
        available: `${stock.availableQty.toLocaleString()} ${material?.unit === "kg" ? "kg" : material?.unit === "m3" ? "m³" : material?.unit || ""}`,
        allocated: `${stock.allocatedQty.toLocaleString()} ${material?.unit === "kg" ? "kg" : material?.unit === "m3" ? "m³" : material?.unit || ""}`,
        remaining: `${remaining.toLocaleString()} ${material?.unit === "kg" ? "kg" : material?.unit === "m3" ? "m³" : material?.unit || ""}`,
        threshold: `${threshold.toLocaleString()} ${material?.unit === "kg" ? "kg" : material?.unit === "m3" ? "m³" : material?.unit || ""}`,
        status,
      };
    });

  // Finished goods stock with names
  const finishedGoodsStock = (stockState.stockLevels || [])
    .filter((s) => s.itemType === "finished")
    .map((stock) => {
      const product = (productsState.products || []).find((p) => p.id === stock.itemId);
      // Calculate remaining quantity automatically: available_quantity - allocated_quantity
      const remaining = stock.availableQty - stock.allocatedQty;
      // Status rule: remaining_quantity <= 0 → "Production requise", remaining_quantity > 0 → "Stock bon"
      const status = remaining <= 0 ? "Production requise" : "Stock bon";
      const unit = product?.unit === "piece" ? "pièces" :
                   product?.unit === "m3" ? "m³" :
                   product?.unit === "poutrelle" ? "poutrelles" : "";

      return {
        product: product?.name || stock.itemId,
        available: `${stock.availableQty.toLocaleString()} ${unit}`,
        allocated: `${stock.allocatedQty.toLocaleString()} ${unit}`,
        remaining: `${remaining.toLocaleString()} ${unit}`,
        status,
      };
    });

  // Compute per-order missing qty for finished goods
  const perOrderMap = buildPerOrderMissingMap(
    orderState.orders || [],
    stockState.stockLevels || []
  );

  const toProduce = (orderState.orders || [])
    .filter((order) => {
      return (
        order.productionStatus === "Production requise" &&
        order.rawMaterialStatus === "Suffisant"
      );
    })
    .map((order) => {
      const product = (productsState.products || []).find(
        (p) => p.id === order.productId
      );

      const missing = perOrderMap.get(order.id) || 0;

      const unit =
        product?.unit === "piece"
          ? " pièces"
          : product?.unit === "m3"
          ? " m³"
          : product?.unit === "poutrelle"
          ? " poutrelles"
          : "";

      return {
        orderId: order.id,
        product: product?.name || order.productId,
        missing: `${missing.toLocaleString()}${unit}`,
        missingQty: missing,
        allocated: order.rawMaterialStatus === "Suffisant" ? "Oui" : "Non",
        status: missing > 0 ? "À produire" : "Prêt",
        hasBatch: false,
      };
    })
    .filter((item) => item.missingQty > 0);

  // Production batches (in production)
  // Include both EN_PRODUCTION (active) and A_PRODUIRE (ready to launch) batches
  const inProduction = (productionState.batches || [])
    .filter((batch) => batch.status === "EN_PRODUCTION")
    .map((batch) => {
      const product = (productsState.products || []).find((p) => p.id === batch.productId);
      const unit = product?.unit === "piece" ? " pièces" :
                   product?.unit === "m3" ? " m³" :
                   product?.unit === "poutrelle" ? " poutrelles" : "";

      return {
        batchId: batch.id,
        orderId: batch.clientOrderId || "N/A",
        product: product?.name || batch.productId,
        quantity: `${batch.plannedQty.toLocaleString()}${unit}`,
        inProduction: `${batch.plannedQty.toLocaleString()}${unit}`,
        status: batch.status === "EN_PRODUCTION" ? "En cours" : "À lancer",
        batchStatus: batch.status, // Store actual status for button logic
      };
    });

  // Completed production (recent history)
  const completedProduction = (productionState.batches || [])
    .filter((batch) => batch.status === "TERMINEE")
    .slice(0, 10)
    .map((batch) => {
      const product = (productsState.products || []).find((p) => p.id === batch.productId);
      const unit = product?.unit === "piece" ? "pièces" :
                   product?.unit === "m3" ? "m³" :
                   product?.unit === "poutrelle" ? "poutrelles" : "";

      return {
        orderId: batch.clientOrderId || "N/A",
        product: product?.name || batch.productId,
        planned: `${batch.plannedQty.toLocaleString()} ${unit}`,
        waste: `${(batch.casse || 0).toLocaleString()} ${unit}`,
        net: `${(batch.netProduced || 0).toLocaleString()} ${unit}`,
        validationDate: batch.completedAt ? new Date(batch.completedAt).toLocaleDateString("fr-FR") : "—",
      };
    });

  // Supplier orders - using store
  const supplierOrderState = useStore(supplierOrderStore);

  // Handle create production for order
  const handleCreateProduction = async (orderId: string) => {
    try {
      const result = await createProductionForOrder(orderId);
      if (result.success) {
        toast.success("Batch de production créé avec succès");
        // Reload data
        await productionStore.loadBatches();
        await orderStore.loadOrders();
        await stockStore.loadStockLevels();
      } else {
        toast.error(result.reason || "Erreur lors de la création de la production");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la création de la production");
    }
  };

  // Handle launch production
  const handleLaunchProduction = async (orderId: string) => {
    // Find batch for this order
    const batch = (productionState.batches || []).find(
      (b) => b.clientOrderId === orderId && b.status === "A_PRODUIRE"
    );
    if (!batch) {
      // Try to create production first
      await handleCreateProduction(orderId);
      return;
    }

    try {
      const result = await launchProduction(batch.id);
      if (result.success) {
        toast.success("Production lancée avec succès");
        await productionStore.loadBatches();
        await stockStore.loadStockLevels();
      } else {
        toast.error(result.reason || "Erreur lors du lancement de la production");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors du lancement de la production");
    }
  };

  // Handle validate production
  const handleValidateProduction = async (batchId: string, casse: number) => {
    try {
      const result = await validateProduction(batchId, casse);
      if (result.success) {
        toast.success("Production terminée et validée avec succès");
        await productionStore.loadBatches();
        await stockStore.loadStockLevels();
        await orderStore.loadOrders();
        setValidateDialogOpen(false);
        setCasseValue("");
        setSelectedBatchId(null);
      } else {
        toast.error(result.reason || "Erreur lors de la validation de la production");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la validation de la production");
    }
  };

  const openValidateDialog = (batchId: string) => {
    setSelectedBatchId(batchId);
    setValidateDialogOpen(true);
  };

  // Helper functions for supplier orders
  const getMaterialName = (materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    return material?.name || materialId;
  };

  const getMaterialUnit = (materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    return material?.unit || "";
  };

  const getSupplierName = (supplierId: string) => {
    const supplier = (supplierOrderState.suppliers || []).find((s) => s.id === supplierId);
    return supplier?.name || supplierId;
  };

  if (stockState.loading && rawMaterialsStock.length === 0 && finishedGoodsStock.length === 0) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="ml-2">Chargement de l'inventaire...</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Inventaire</h1>
          <p className="text-gray-600">
            Gestion des matières premières, produits finis, réceptions et production
          </p>
        </div>

        {(stockState.error || materialsState.error || productsState.error || productionState.error) && (
          <Alert variant="destructive">
            <AlertDescription>
              {stockState.error || materialsState.error || productsState.error || productionState.error}
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="raw-materials">Matières Premières</TabsTrigger>
            <TabsTrigger value="finished-goods">Produits Finis</TabsTrigger>
            <TabsTrigger value="supplier-orders">Commandes Fournisseurs</TabsTrigger>
            <TabsTrigger value="production">Production</TabsTrigger>
          </TabsList>

          <TabsContent value="raw-materials" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Stock Matières Premières</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Quantité disponible</TableHead>
                      <TableHead>Quantité allouée</TableHead>
                      <TableHead>Quantité restante</TableHead>
                      <TableHead>Seuil minimum</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawMaterialsStock.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Aucune matière première
                        </TableCell>
                      </TableRow>
                    ) : (
                      rawMaterialsStock.map((material, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{material.name}</TableCell>
                          <TableCell>{material.available}</TableCell>
                          <TableCell>{material.allocated}</TableCell>
                          <TableCell>{material.remaining}</TableCell>
                          <TableCell>{material.threshold}</TableCell>
                          <TableCell>
                            <Badge 
                              variant={
                                material.status === "Stock bon" ? "default" :
                                material.status === "Faible" ? "secondary" :
                                "destructive"
                              }
                            >
                              {material.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finished-goods" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Stock Produits Finis</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité disponible</TableHead>
                      <TableHead>Quantité allouée</TableHead>
                      <TableHead>Quantité restante</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {finishedGoodsStock.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                          Aucun produit fini
                        </TableCell>
                      </TableRow>
                    ) : (
                      finishedGoodsStock.map((product, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{product.product}</TableCell>
                          <TableCell>{product.available}</TableCell>
                          <TableCell>{product.allocated}</TableCell>
                          <TableCell>{product.remaining}</TableCell>
                          <TableCell>
                            <Badge variant={product.status === "Stock bon" ? "default" : "destructive"}>
                              {product.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="supplier-orders" className="space-y-6">
            {/* Section 1: Livraisons en attente de confirmation */}
            <Card>
              <CardHeader>
                <CardTitle>Livraisons en attente de confirmation</CardTitle>
                <CardDescription>
                  Commandes où status_livraison = "En attente" - Confirmer la réception
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Fournisseur</TableHead>
                      <TableHead>Matière Première</TableHead>
                      <TableHead>Quantité Commandée</TableHead>
                      <TableHead>Date Prévue</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(supplierOrderState.supplierOrders || [])
                      .filter((order) => order.statusLivraison === "En attente")
                      .length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          Aucune livraison en attente de confirmation
                        </TableCell>
                      </TableRow>
                    ) : (
                      (supplierOrderState.supplierOrders || [])
                        .filter((order) => order.statusLivraison === "En attente")
                        .map((order) => (
                            <TableRow key={order.id}>
                              <TableCell className="font-medium">{order.id}</TableCell>
                              <TableCell>{getSupplierName(order.supplierId)}</TableCell>
                              <TableCell>
                                {getMaterialName(order.rawMaterialId)} ({getMaterialUnit(order.rawMaterialId)})
                              </TableCell>
                              <TableCell>
                                {order.quantityOrdered.toLocaleString()} {getMaterialUnit(order.rawMaterialId)}
                              </TableCell>
                              <TableCell>
                                {order.expectedDeliveryDate
                                  ? new Date(order.expectedDeliveryDate).toLocaleDateString("fr-FR")
                                  : "—"}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">{order.statusLivraison}</Badge>
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={async () => {
                                    try {
                                      await supplierOrderStore.markDelivered(order.id);
                                      toast.success("Livraison confirmée avec succès");
                                      await supplierOrderStore.loadOrders();
                                    } catch (error) {
                                      toast.error(
                                        error instanceof Error ? error.message : "Erreur lors de la confirmation"
                                      );
                                    }
                                  }}
                                  disabled={supplierOrderState.loading}
                                >
                                  Confirmer livraison
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section 2: Livraisons en attente d'inspection qualité */}
            <Card>
              <CardHeader>
                <CardTitle>Livraisons en attente d'inspection qualité</CardTitle>
                <CardDescription>
                  Commandes où status_livraison = "Livré" ET status_quality = "En attente"
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Fournisseur</TableHead>
                      <TableHead>Matière Première</TableHead>
                      <TableHead>Quantité Commandée</TableHead>
                      <TableHead>Statut Livraison</TableHead>
                      <TableHead>Statut Qualité</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(supplierOrderState.supplierOrders || [])
                      .filter((order) => order.statusLivraison === "Livré" && order.statusQuality === "En attente")
                      .length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                          Aucune inspection qualité en attente
                        </TableCell>
                      </TableRow>
                    ) : (
                      (supplierOrderState.supplierOrders || [])
                        .filter((order) => order.statusLivraison === "Livré" && order.statusQuality === "En attente")
                        .map((order) => (
                            <TableRow key={order.id}>
                              <TableCell className="font-medium">{order.id}</TableCell>
                              <TableCell>{getSupplierName(order.supplierId)}</TableCell>
                              <TableCell>{getMaterialName(order.rawMaterialId)}</TableCell>
                              <TableCell>{order.quantityOrdered.toLocaleString()}</TableCell>
                              <TableCell>
                                <Badge variant="default">{order.statusLivraison}</Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline">{order.statusQuality}</Badge>
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedQualityOrderId(order.id);
                                    setQualityModalOpen(true);
                                  }}
                                >
                                  Inspection qualité
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section 3: Commandes fournisseurs terminées */}
            <Card>
              <CardHeader>
                <CardTitle>Commandes fournisseurs terminées</CardTitle>
                <CardDescription>
                  Commandes où status_quality = "Validé"
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Fournisseur</TableHead>
                      <TableHead>Matière Première</TableHead>
                      <TableHead>Quantité Commandée</TableHead>
                      <TableHead>Quantité Défectueuse</TableHead>
                      <TableHead>Quantité Nette Reçue</TableHead>
                      <TableHead>Date Livraison</TableHead>
                      <TableHead>Statut Qualité</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(supplierOrderState.supplierOrders || [])
                      .filter((order) => order.statusQuality === "Validé")
                      .length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                          Aucune commande terminée
                        </TableCell>
                      </TableRow>
                    ) : (
                      (supplierOrderState.supplierOrders || [])
                        .filter((order) => order.statusQuality === "Validé")
                        .map((order) => (
                            <TableRow key={order.id}>
                              <TableCell className="font-medium">{order.id}</TableCell>
                              <TableCell>{getSupplierName(order.supplierId)}</TableCell>
                              <TableCell>
                                {getMaterialName(order.rawMaterialId)} ({getMaterialUnit(order.rawMaterialId)})
                              </TableCell>
                              <TableCell>
                                {order.quantityOrdered.toLocaleString()} {getMaterialUnit(order.rawMaterialId)}
                              </TableCell>
                              <TableCell className="text-destructive">
                                {order.defectiveQuantity.toLocaleString()} {getMaterialUnit(order.rawMaterialId)}
                              </TableCell>
                              <TableCell className="font-medium text-green-600">
                                {order.netReceived.toLocaleString()} {getMaterialUnit(order.rawMaterialId)}
                              </TableCell>
                              <TableCell>
                                {order.updatedAt ? new Date(order.updatedAt).toLocaleDateString("fr-FR") : "—"}
                              </TableCell>
                              <TableCell>
                                <Badge variant="default">{order.statusQuality}</Badge>
                              </TableCell>
                            </TableRow>
                          ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="production" className="space-y-6">
            {/* Section A: À produire */}
            <Card>
              <CardHeader>
                <CardTitle>À produire</CardTitle>
                <CardDescription>Commandes nécessitant une production</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité manquante</TableHead>
                      <TableHead>Matériaux alloués</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {toProduce.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Aucune production requise
                        </TableCell>
                      </TableRow>
                    ) : (
                      toProduce.map((item) => (
                        <TableRow key={item.orderId}>
                          <TableCell className="font-medium">{item.orderId}</TableCell>
                          <TableCell>{item.product}</TableCell>
                          <TableCell>{item.missing}</TableCell>
                          <TableCell>
                            <Badge variant={item.allocated === "Oui" ? "default" : "destructive"}>
                              {item.allocated}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {/* UI GUARD: À produire table always shows "Créer batch" button only */}
                            {/* "Lancer la production" button appears only in "En production" tab */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleCreateProduction(item.orderId)}
                              disabled={productionState.loading}
                            >
                              {productionState.loading ? (
                                <>
                                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                  Création...
                                </>
                              ) : (
                                "Créer batch"
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section B: En production */}
            <Card>
              <CardHeader>
                <CardTitle>En production</CardTitle>
                <CardDescription>Commandes en cours de production</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité planifiée</TableHead>
                      <TableHead>En production</TableHead>
                      <TableHead>Statut</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inProduction.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Aucune production en cours
                        </TableCell>
                      </TableRow>
                    ) : (
                      inProduction.map((item) => (
                        <TableRow key={item.batchId}>
                          <TableCell className="font-medium">{item.orderId}</TableCell>
                          <TableCell>{item.product}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>{item.inProduction}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">{item.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {/* Show "Lancer la production" for A_PRODUIRE batches, "Terminer" for EN_PRODUCTION */}
                            {item.batchStatus === "A_PRODUIRE" ? (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={async () => {
                                  try {
                                    const result = await launchProduction(item.batchId);
                                    if (result.success) {
                                      toast.success("Production lancée avec succès");
                                      await productionStore.loadBatches();
                                      await stockStore.loadStockLevels();
                                    } else {
                                      toast.error(result.reason || "Erreur lors du lancement de la production");
                                    }
                                  } catch (error) {
                                    toast.error(error instanceof Error ? error.message : "Erreur lors du lancement de la production");
                                  }
                                }}
                                disabled={productionState.loading}
                              >
                                {productionState.loading ? (
                                  <>
                                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                                    Lancement...
                                  </>
                                ) : (
                                  "Lancer la production"
                                )}
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openValidateDialog(item.batchId)}
                                disabled={productionState.loading}
                              >
                                Terminer la production
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section C: Production terminée */}
            <Card>
              <CardHeader>
                <CardTitle>Production terminée</CardTitle>
                <CardDescription>Historique récent des productions terminées</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité planifiée</TableHead>
                      <TableHead>Casse</TableHead>
                      <TableHead>Net produit</TableHead>
                      <TableHead>Date de validation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {completedProduction.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                          Aucune production terminée
                        </TableCell>
                      </TableRow>
                    ) : (
                      completedProduction.map((item, idx) => (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{item.orderId}</TableCell>
                          <TableCell>{item.product}</TableCell>
                          <TableCell>{item.planned}</TableCell>
                          <TableCell className="text-destructive">{item.waste}</TableCell>
                          <TableCell className="font-medium">{item.net}</TableCell>
                          <TableCell className="text-muted-foreground">{item.validationDate}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Validate Production Dialog */}
      <Dialog open={validateDialogOpen} onOpenChange={setValidateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Terminer la production</DialogTitle>
            <DialogDescription>
              Entrez la quantité de casse pour valider la production
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="casse">Casse (quantité perdue)</Label>
              <Input
                id="casse"
                type="number"
                min="0"
                placeholder="0"
                value={casseValue}
                onChange={(e) => setCasseValue(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setValidateDialogOpen(false)}>
                Annuler
              </Button>
              <Button
                onClick={() => {
                  if (selectedBatchId && casseValue !== "") {
                    handleValidateProduction(selectedBatchId, parseInt(casseValue) || 0);
                  }
                }}
                disabled={!casseValue || productionState.loading}
              >
                {productionState.loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Validation...
                  </>
                ) : (
                  "Valider"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {selectedQualityOrderId && (
        <QualityInspectionModal
          open={qualityModalOpen}
          onOpenChange={(open) => {
            setQualityModalOpen(open);
            if (!open) {
              setSelectedQualityOrderId(null);
            }
          }}
          orderId={selectedQualityOrderId}
          quantityOrdered={
            (supplierOrderState.supplierOrders || []).find((o) => o.id === selectedQualityOrderId)
              ?.quantityOrdered || 0
          }
          rawMaterialId={
            (supplierOrderState.supplierOrders || []).find((o) => o.id === selectedQualityOrderId)
              ?.rawMaterialId || ""
          }
        />
      )}
    </DashboardLayout>
  );
};

export default Inventory;
