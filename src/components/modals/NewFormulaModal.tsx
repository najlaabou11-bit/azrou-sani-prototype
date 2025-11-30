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
import { FinishedProduct, ProductionFormula } from "@/domain/models";
import { toast } from "sonner";

interface NewFormulaModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productsWithoutFormula: FinishedProduct[];
  onSave: (values: ProductionFormula) => Promise<void>;
}

const NewFormulaModal = ({ open, onOpenChange, productsWithoutFormula, onSave }: NewFormulaModalProps) => {
  const [productId, setProductId] = useState("");
  const [cementKgPerUnit, setCementKgPerUnit] = useState("");
  const [sandM3PerUnit, setSandM3PerUnit] = useState("");
  const [gravelM3PerUnit, setGravelM3PerUnit] = useState("");
  const [waterLPerUnit, setWaterLPerUnit] = useState("");
  const [petrolLPerUnit, setPetrolLPerUnit] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset form when modal opens/closes
  useEffect(() => {
    if (!open) {
      setProductId("");
      setCementKgPerUnit("");
      setSandM3PerUnit("");
      setGravelM3PerUnit("");
      setWaterLPerUnit("");
      setPetrolLPerUnit("");
    }
  }, [open]);

  const handleSubmit = async () => {
    // Validate productId
    if (!productId) {
      toast.error("Veuillez sélectionner un produit");
      return;
    }

    // Validate inputs
    const cement = parseFloat(cementKgPerUnit);
    const sand = parseFloat(sandM3PerUnit);
    const gravel = parseFloat(gravelM3PerUnit);
    const water = parseFloat(waterLPerUnit);
    const petrol = parseFloat(petrolLPerUnit);

    if (isNaN(cement) || cement <= 0) {
      toast.error("Ciment doit être un nombre positif");
      return;
    }
    if (isNaN(sand) || sand <= 0) {
      toast.error("Sable doit être un nombre positif");
      return;
    }
    if (isNaN(gravel) || gravel <= 0) {
      toast.error("Gravier doit être un nombre positif");
      return;
    }
    if (isNaN(water) || water <= 0) {
      toast.error("Eau doit être un nombre positif");
      return;
    }
    if (isNaN(petrol) || petrol <= 0) {
      toast.error("Pétrel doit être un nombre positif");
      return;
    }

    setLoading(true);
    try {
      await onSave({
        productId,
        cementKgPerUnit: cement,
        sandM3PerUnit: sand,
        gravelM3PerUnit: gravel,
        waterLPerUnit: water,
        petrolLPerUnit: petrol,
      });
      toast.success("Formule créée avec succès");
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la création");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" showClose={false}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Nouvelle formule</DialogTitle>
              <DialogDescription>
                Créer une nouvelle formule de production pour un produit
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button variant="ghost" size="icon">
                <X className="w-4 h-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="product">Produit *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger id="product">
                <SelectValue placeholder="Sélectionner un produit" />
              </SelectTrigger>
              <SelectContent>
                {productsWithoutFormula.length === 0 ? (
                  <SelectItem value="none" disabled>
                    Aucun produit disponible
                  </SelectItem>
                ) : (
                  productsWithoutFormula.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="cement">Ciment (kg) *</Label>
              <Input
                id="cement"
                type="number"
                min="0"
                step="0.01"
                value={cementKgPerUnit}
                onChange={(e) => setCementKgPerUnit(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sand">Sable (m³) *</Label>
              <Input
                id="sand"
                type="number"
                min="0"
                step="0.01"
                value={sandM3PerUnit}
                onChange={(e) => setSandM3PerUnit(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="gravel">Gravier (m³) *</Label>
              <Input
                id="gravel"
                type="number"
                min="0"
                step="0.01"
                value={gravelM3PerUnit}
                onChange={(e) => setGravelM3PerUnit(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="water">Eau (L) *</Label>
              <Input
                id="water"
                type="number"
                min="0"
                step="0.01"
                value={waterLPerUnit}
                onChange={(e) => setWaterLPerUnit(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="petrol">Pétrel (L) *</Label>
              <Input
                id="petrol"
                type="number"
                min="0"
                step="0.01"
                value={petrolLPerUnit}
                onChange={(e) => setPetrolLPerUnit(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={handleSubmit} disabled={loading || productsWithoutFormula.length === 0} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Création...
                </>
              ) : (
                "Créer la formule"
              )}
            </Button>

            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Annuler
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default NewFormulaModal;

