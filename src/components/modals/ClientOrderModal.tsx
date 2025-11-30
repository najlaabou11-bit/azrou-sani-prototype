// src/components/modals/ClientOrderModal.tsx

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Loader2 } from "lucide-react";
import { orderStore } from "@/state/orderStore";
import { productsStore } from "@/state/productsStore";
import { stockStore } from "@/state/stockStore";
import { useStore } from "@/state/hooks";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { calculateRequiredRawMaterials } from "@/domain/usecases/materialsAllocation";
import { rawMaterials } from "@/domain/rawMaterials";

import { ClientOrder } from "@/domain/models";

interface ClientOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderToEdit?: ClientOrder | null;
  onSave?: () => void;
}

const ClientOrderModal = ({ open, onOpenChange, orderToEdit, onSave }: ClientOrderModalProps) => {
  const [clientName, setClientName] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [driverName, setDriverName] = useState("");

  // Calculate total amount automatically
  const totalAmount = quantity && unitPrice ? (parseFloat(quantity) * parseFloat(unitPrice)).toString() : "";

  // Check if editing is disabled
  const isEditDisabled = orderToEdit && (
    (orderToEdit.deliveryStatus as string) === "En cours de livraison" || 
    orderToEdit.deliveryStatus === "Livrée"
  );

  // Pre-fill form when editing
  useEffect(() => {
    if (orderToEdit && open) {
      setClientName(orderToEdit.clientName || "");
      setProductId(orderToEdit.productId || "");
      setQuantity(orderToEdit.quantity?.toString() || "");
      // Calculate unit price from amount / quantity
      const calculatedUnitPrice = orderToEdit.quantity > 0 
        ? (orderToEdit.amount / orderToEdit.quantity).toString() 
        : "";
      setUnitPrice(calculatedUnitPrice);
      setDriverName(orderToEdit.driverName || "");
    } else if (!orderToEdit && open) {
      // Reset form for create mode
      setClientName("");
      setProductId("");
      setQuantity("");
      setUnitPrice("");
      setDriverName("");
    }
  }, [orderToEdit, open]);

  // NEW: async raw-material estimation state
  const [rmEstimation, setRmEstimation] = useState<any[] | null>(null);

  const orderState = useStore(orderStore);
  const productsState = useStore(productsStore);
  const stockState = useStore(stockStore);

  // Load products + stock when modal opens
  useEffect(() => {
    if (open) {
      productsStore.loadProducts();
      stockStore.loadStockLevels();
    }
  }, [open]);

  // ---------- FINISHED GOODS PREVIEW ----------
  const getFinishedGoodsPreview = () => {
    if (!productId || !quantity) return null;

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) return null;

    const fgStock = (stockState.stockLevels || []).find(
      (s) => s.itemId === productId && s.itemType === "finished"
    );

    if (!fgStock) return null;

    const currentAvailable = Number(fgStock.availableQty ?? 0);
    const currentAllocated = Number(fgStock.allocatedQty ?? 0);
    const currentRemaining = currentAvailable - currentAllocated;

    // If there is ALREADY a shortage, do NOT accumulate.
    // Show production needed ONLY for the current order.
    if (currentRemaining < 0) {
      const product = (productsState.products || []).find((p) => p.id === productId);
      const unit =
        product?.unit === "piece"
          ? "pièces"
          : product?.unit === "m3"
          ? "m³"
          : product?.unit === "poutrelle"
          ? "poutrelles"
          : "";

      return {
        currentAvailable,
        currentAllocated,
        currentRemaining,
        newAllocated: currentAllocated + qty,
        newRemaining: currentAvailable - (currentAllocated + qty),
        unit,
        productionRequired: true,
        missingQty: qty,
      };
    }

    // Normal case: calculate missing ONLY caused by this order
    const newAllocated = currentAllocated + qty;
    const newRemaining = currentAvailable - newAllocated;
    const missingQty = newRemaining < 0 ? Math.abs(newRemaining) : 0;

    const product = (productsState.products || []).find((p) => p.id === productId);
    const unit =
      product?.unit === "piece"
        ? "pièces"
        : product?.unit === "m3"
        ? "m³"
        : product?.unit === "poutrelle"
        ? "poutrelles"
        : "";

    return {
      currentAvailable,
      currentAllocated,
      currentRemaining,
      newAllocated,
      newRemaining,
      unit,
      productionRequired: missingQty > 0,
      missingQty,
    };
  };

  // ---------- RAW MATERIAL PREVIEW (ASYNC) ----------
  const getRawMaterialsEstimation = async () => {
    const fgPreview = getFinishedGoodsPreview();
    if (!fgPreview || !fgPreview.productionRequired || fgPreview.missingQty <= 0) {
      return null;
    }

    try {
      const requirements = await calculateRequiredRawMaterials(
        productId,
        fgPreview.missingQty
      );

      return requirements.map((req) => {
        const rmStock = (stockState.stockLevels || []).find(
          (s) => s.itemId === req.id && s.itemType === "raw"
        );

        const material = rawMaterials.find((m) => m.id === req.id);

        const available = rmStock?.availableQty ?? 0;
        const allocated = rmStock?.allocatedQty ?? 0;
        const remaining = available - allocated;

        return {
          id: req.id,
          name: material?.name || req.id,
          unit: material?.unit || "",
          required: req.requiredQty,
          available,
          allocated,
          remaining,
          sufficient: remaining >= req.requiredQty,
        };
      });
    } catch (err) {
      console.error("RM estimation failed:", err);
      return null;
    }
  };

  // ---------- UPDATE RM ESTIMATION WHEN PRODUCT / QTY CHANGES ----------
  useEffect(() => {
    const refresh = async () => {
      const est = await getRawMaterialsEstimation();
      setRmEstimation(est);
    };

    refresh();
  }, [productId, quantity, stockState.stockLevels]);

  // ---------- HANDLE SUBMIT ----------
  const handleSubmit = async () => {
    if (isEditDisabled) {
      toast.error("Cette commande ne peut plus être modifiée.");
      return;
    }

    if (!clientName.trim()) return toast.error("Le nom du client est requis");
    if (!productId) return toast.error("Le produit est requis");

    const qty = parseFloat(quantity);
    if (!quantity || isNaN(qty) || qty <= 0)
      return toast.error("La quantité doit être un nombre positif");

    const unitPriceNum = parseFloat(unitPrice);
    if (!unitPrice || isNaN(unitPriceNum) || unitPriceNum <= 0)
      return toast.error("Le prix unitaire doit être un nombre positif");

    const calculatedAmount = parseFloat(totalAmount);
    if (!totalAmount || isNaN(calculatedAmount) || calculatedAmount <= 0)
      return toast.error("Le montant total doit être un nombre positif");

    try {
      if (orderToEdit) {
        // Edit mode
        await orderStore.updateOrder(orderToEdit.id, {
          clientName: clientName.trim(),
          productId,
          quantity: qty,
          amount: calculatedAmount,
          driverName: driverName.trim() || undefined,
        });

        toast.success("Commande modifiée avec succès");
        if (onSave) onSave();
      } else {
        // Create mode
        await orderStore.addOrder({
          clientName: clientName.trim(),
          productId,
          quantity: qty,
          amount: calculatedAmount,
          deliveryStatus: "En attente",
          driverName: driverName.trim() || undefined,
        });

        toast.success("Commande créée avec succès");
      }

      await orderStore.loadOrders();
      await stockStore.loadStockLevels();

      setClientName("");
      setProductId("");
      setQuantity("");
      setUnitPrice("");
      setDriverName("");

      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la sauvegarde"
      );
    }
  };

  const fgPreview = getFinishedGoodsPreview();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" showClose={false}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">
                {orderToEdit ? "Modifier commande" : "Nouvelle commande client"}
              </DialogTitle>
              <DialogDescription>
                {orderToEdit ? "Modifier les détails de la commande" : "Créer une nouvelle commande pour un client"}
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" size="icon">
                <X className="w-4 h-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        {/* FORM */}
        <div className="space-y-4 py-4">
          {isEditDisabled && (
            <Alert variant="destructive">
              <AlertDescription>
                Cette commande ne peut plus être modifiée.
              </AlertDescription>
            </Alert>
          )}

          {/* CLIENT */}
          <div className="space-y-2">
            <Label htmlFor="client">Client *</Label>
            <Input
              id="client"
              placeholder="Nom du client"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              disabled={isEditDisabled}
            />
          </div>

          {/* PRODUCT */}
          <div className="space-y-2">
            <Label htmlFor="product">Produit *</Label>
            <Select value={productId} onValueChange={setProductId} disabled={isEditDisabled}>
              <SelectTrigger id="product">
                <SelectValue placeholder="Sélectionner un produit" />
              </SelectTrigger>
              <SelectContent>
                {(productsState.products || []).map((product) => (
                  <SelectItem key={product.id} value={product.id}>
                    {product.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* QTY + PRICE */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Quantité *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={isEditDisabled}
              />
            </div>
            <div className="space-y-2">
              <Label>Prix unitaire (DH) *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                disabled={isEditDisabled}
              />
            </div>
          </div>

          {/* TOTAL AMOUNT (READ-ONLY) */}
          <div className="space-y-2">
            <Label>Montant total (DH)</Label>
            <Input
              type="number"
              disabled
              value={totalAmount}
              className="bg-muted"
            />
          </div>

          {/* FINISHED GOODS PREVIEW */}
          {fgPreview && (
            <Card className="bg-accent/50">
              <CardContent className="pt-6">
                <h4 className="font-semibold mb-3">Disponibilité Produits Finis</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stock dispo :</span>
                    <span>{fgPreview.currentAvailable} {fgPreview.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Stock alloué :</span>
                    <span>{fgPreview.newAllocated} {fgPreview.unit}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Restant apr. alloc :</span>
                    <span className={fgPreview.newRemaining < 0 ? "text-destructive" : "text-success"}>
                      {fgPreview.newRemaining} {fgPreview.unit}
                    </span>
                  </div>

                  {fgPreview.productionRequired && (
                    <div className="flex justify-between pt-2 border-t">
                      <span className="font-semibold">Production requise :</span>
                      <span className="font-bold text-destructive">
                        {fgPreview.missingQty} {fgPreview.unit}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* RAW MATERIALS */}
          {rmEstimation && rmEstimation.length > 0 && (
            <Card className="bg-accent/50">
              <CardContent className="pt-6">
                <h4 className="font-semibold mb-3">Estimation Matières Premières</h4>
                <div className="space-y-3">
                  {rmEstimation.map((rm) => (
                    <div key={rm.id} className="pb-2 border-b last:border-0">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{rm.name}</span>
                        <span
                          className={`text-xs px-2 py-1 rounded ${
                            rm.sufficient ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                          }`}
                        >
                          {rm.sufficient ? "Suffisant" : "Achat requis"}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground mt-1">
                        <div>Requis: {rm.required} {rm.unit}</div>
                        <div>Disponible: {rm.available} {rm.unit}</div>
                        <div>Alloué: {rm.allocated} {rm.unit}</div>
                        <div className={rm.remaining < 0 ? "text-destructive" : ""}>
                          Restant: {rm.remaining} {rm.unit}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* SUBMIT */}
          <div className="flex gap-3 pt-4">
            <Button 
              onClick={handleSubmit} 
              disabled={orderState.loading || isEditDisabled} 
              className="flex-1"
            >
              {orderState.loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {orderToEdit ? "Enregistrement..." : "Création..."}
                </>
              ) : (
                orderToEdit ? "Enregistrer" : "Créer la commande"
              )}
            </Button>

            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={orderState.loading}
            >
              Annuler
            </Button>
          </div>

        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ClientOrderModal;
