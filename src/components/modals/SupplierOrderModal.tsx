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
import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";
import { supplierOrderStore } from "@/state/supplierOrderStore";
import { materialsStore } from "@/state/materialsStore";
import { stockStore } from "@/state/stockStore";
import { useStore } from "@/state/hooks";
import { toast } from "sonner";

interface SupplierOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SupplierOrderModal = ({ open, onOpenChange }: SupplierOrderModalProps) => {
  const [supplierId, setSupplierId] = useState("");
  const [rawMaterialId, setRawMaterialId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const supplierOrderState = useStore(supplierOrderStore);
  const materialsState = useStore(materialsStore);
  const stockState = useStore(stockStore);

  useEffect(() => {
    if (open) {
      // Load suppliers and materials when modal opens
      supplierOrderStore.loadSuppliers();
      materialsStore.loadMaterials();
      stockStore.loadStockLevels();
      
      // Reset form
      setSupplierId("");
      setRawMaterialId("");
      setQuantity("");
      setUnitPrice("");
      setDeliveryDate("");
    }
  }, [open]);

  // Calculate total cost
  const totalCost = quantity && unitPrice ? Number(quantity) * Number(unitPrice) : 0;

  // Get current stock level for selected material
  const currentStock = rawMaterialId
    ? (stockState.stockLevels || []).find((s) => s.itemId === rawMaterialId && s.itemType === "raw")
    : null;

  const remainingAfterOrder = currentStock
    ? (currentStock.availableQty || 0) - (currentStock.allocatedQty || 0) + Number(quantity || 0)
    : null;

  const handleSubmit = async () => {
    if (!supplierId || !rawMaterialId || !quantity || !unitPrice) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    const qty = Number(quantity);
    const price = Number(unitPrice);

    if (qty <= 0 || price <= 0) {
      toast.error("La quantité et le prix doivent être supérieurs à 0");
      return;
    }

    setIsSubmitting(true);

    try {
      // Format delivery date (convert from YYYY-MM-DD to ISO string if provided)
      const formattedDate = deliveryDate ? new Date(deliveryDate).toISOString().split("T")[0] : undefined;

      await supplierOrderStore.createOrder({
        supplierId,
        rawMaterialId,
        quantityOrdered: qty,
        unitPrice: price,
        expectedDeliveryDate: formattedDate,
        statusLivraison: "En attente",
        statusQuality: "En attente",
      });

      toast.success("Commande fournisseur créée avec succès");
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la création de la commande"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" showClose={false}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Créer une commande fournisseur</DialogTitle>
              <DialogDescription>
                Ajouter une nouvelle commande de matières premières
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" size="icon">
                <X className="w-4 h-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label>Fournisseur *</Label>
            <Select value={supplierId} onValueChange={setSupplierId}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner un fournisseur" />
              </SelectTrigger>
              <SelectContent>
                {(supplierOrderState.suppliers || []).map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Matière Première *</Label>
            <Select value={rawMaterialId} onValueChange={setRawMaterialId}>
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner une matière première" />
              </SelectTrigger>
              <SelectContent>
                {(materialsState.materials || [])
                  .filter((m) => m.id.startsWith("RM"))
                  .map((material) => (
                    <SelectItem key={material.id} value={material.id}>
                      {material.name} ({material.unit})
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Quantité *</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="Quantité commandée"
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
              placeholder="Prix par unité"
            />
          </div>

          <div className="space-y-2">
            <Label>Date de livraison prévue</Label>
            <Input
              type="date"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
            />
          </div>

          {currentStock && (
            <Card className="bg-accent/50">
              <CardContent className="pt-6">
                <h4 className="font-semibold mb-3">Intelligence de Stock</h4>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantité Disponible Actuelle :</span>
                    <span className="font-medium">
                      {(currentStock.availableQty || 0).toLocaleString()}{" "}
                      {(materialsState.materials || []).find((m) => m.id === rawMaterialId)?.unit ||
                        ""}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantité Allouée :</span>
                    <span className="font-medium">
                      {(currentStock.allocatedQty || 0).toLocaleString()}{" "}
                      {(materialsState.materials || []).find((m) => m.id === rawMaterialId)?.unit ||
                        ""}
                    </span>
                  </div>
                  {quantity && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Quantité Disponible Après Réception :
                      </span>
                      <span
                        className={`font-bold ${
                          remainingAfterOrder !== null && remainingAfterOrder > 0
                            ? "text-green-600"
                            : "text-destructive"
                        }`}
                      >
                        {remainingAfterOrder !== null ? remainingAfterOrder.toLocaleString() : "—"}{" "}
                        {(materialsState.materials || []).find((m) => m.id === rawMaterialId)
                          ?.unit || ""}
                      </span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-3">Calcul automatique</h4>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Coût total :</span>
                <span className="text-2xl font-bold">{totalCost.toLocaleString()} DH</span>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3 pt-4">
            <Button
              className="flex-1"
              onClick={handleSubmit}
              disabled={isSubmitting || !supplierId || !rawMaterialId || !quantity || !unitPrice}
            >
              {isSubmitting ? "Création..." : "Créer la commande"}
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Annuler
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SupplierOrderModal;
