import { useState } from "react";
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
import { Card, CardContent } from "@/components/ui/card";
import { X } from "lucide-react";
import { supplierOrderStore } from "@/state/supplierOrderStore";
import { materialsStore } from "@/state/materialsStore";
import { useStore } from "@/state/hooks";
import { toast } from "sonner";

interface QualityInspectionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  quantityOrdered: number;
  rawMaterialId: string;
}

const QualityInspectionModal = ({
  open,
  onOpenChange,
  orderId,
  quantityOrdered,
  rawMaterialId,
}: QualityInspectionModalProps) => {
  const [defectiveQuantity, setDefectiveQuantity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const materialsState = useStore(materialsStore);

  const getMaterialName = (materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    return material?.name || materialId;
  };

  const getMaterialUnit = (materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    return material?.unit || "";
  };

  const defectiveQtyNum = Number(defectiveQuantity) || 0;
  const netReceived = Math.max(0, quantityOrdered - defectiveQtyNum);

  const handleSubmit = async () => {
    if (defectiveQuantity === "") {
      toast.error("Veuillez entrer la quantité défectueuse");
      return;
    }

    const defectiveQty = Number(defectiveQuantity);

    if (defectiveQty < 0) {
      toast.error("La quantité défectueuse ne peut pas être négative");
      return;
    }

    if (defectiveQty > quantityOrdered) {
      toast.error("La quantité défectueuse ne peut pas être supérieure à la quantité commandée");
      return;
    }

    setIsSubmitting(true);

    try {
      await supplierOrderStore.validateQuality(orderId, defectiveQty);
      toast.success("Inspection qualité validée avec succès. Le stock a été mis à jour.");
      onOpenChange(false);
      setDefectiveQuantity("");
      
      // Reload orders to update UI
      await supplierOrderStore.loadOrders();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de la validation de l'inspection qualité"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setDefectiveQuantity("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl" showClose={false}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Inspection Qualité</DialogTitle>
              <DialogDescription>
                Valider la qualité des matières premières reçues
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" size="icon" disabled={isSubmitting}>
                <X className="w-4 h-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-3">Détails de la Commande</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Matière Première :</span>
                  <span className="font-medium">
                    {getMaterialName(rawMaterialId)} ({getMaterialUnit(rawMaterialId)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantité Commandée :</span>
                  <span className="font-medium">
                    {quantityOrdered.toLocaleString()} {getMaterialUnit(rawMaterialId)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label>
              Quantité Défectueuse ({getMaterialUnit(rawMaterialId)}) *
            </Label>
            <Input
              type="number"
              min="0"
              max={quantityOrdered}
              step="0.01"
              value={defectiveQuantity}
              onChange={(e) => setDefectiveQuantity(e.target.value)}
              placeholder="Entrer la quantité défectueuse"
            />
            <p className="text-xs text-muted-foreground">
              Quantité de matières premières défectueuses ou non conformes trouvées
            </p>
          </div>

          <Card className="bg-accent/50">
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-3">Résultat du Calcul</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantité Commandée :</span>
                  <span className="font-medium">
                    {quantityOrdered.toLocaleString()} {getMaterialUnit(rawMaterialId)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantité Défectueuse :</span>
                  <span className="font-medium text-destructive">
                    {defectiveQtyNum.toLocaleString()} {getMaterialUnit(rawMaterialId)}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2 mt-2">
                  <span className="font-semibold">Quantité Nette Reçue :</span>
                  <span className="font-bold text-lg text-green-600">
                    {netReceived.toLocaleString()} {getMaterialUnit(rawMaterialId)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3">
                La quantité nette reçue sera ajoutée au stock disponible après validation.
              </p>
            </CardContent>
          </Card>

          <div className="flex gap-3 pt-4">
            <Button
              className="flex-1"
              onClick={handleSubmit}
              disabled={isSubmitting || defectiveQuantity === ""}
            >
              {isSubmitting ? "Validation..." : "Valider l'inspection"}
            </Button>
            <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Annuler
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default QualityInspectionModal;

