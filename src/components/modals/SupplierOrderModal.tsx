import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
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

interface SupplierOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SupplierOrderModal = ({ open, onOpenChange }: SupplierOrderModalProps) => {
  const [supplier, setSupplier] = useState("Cimenterie Atlas");
  const [material, setMaterial] = useState("Ciment (kg)");
  const [quantity, setQuantity] = useState("1200");
  const [unitPrice, setUnitPrice] = useState("1");
  const [deliveryDate, setDeliveryDate] = useState("11/16/2025");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-2xl">Créer une commande fournisseur</DialogTitle>
              <DialogDescription>
                Ajouter une nouvelle commande de matières premières
              </DialogDescription>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label>Fournisseur</Label>
            <Select value={supplier} onValueChange={setSupplier}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Cimenterie Atlas">Cimenterie Atlas</SelectItem>
                <SelectItem value="Sablière du Nord">Sablière du Nord</SelectItem>
                <SelectItem value="Carrière Maroc">Carrière Maroc</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Matière Première</Label>
            <Select value={material} onValueChange={setMaterial}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Ciment (kg)">Ciment (kg)</SelectItem>
                <SelectItem value="Sable (m³)">Sable (m³)</SelectItem>
                <SelectItem value="Gravier (m³)">Gravier (m³)</SelectItem>
                <SelectItem value="Eau (L)">Eau (L)</SelectItem>
                <SelectItem value="Pétrel (kg)">Pétrel (kg)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Quantité</Label>
            <Input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Prix unitaire (DH)</Label>
            <Input
              type="number"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Date de livraison prévue</Label>
            <Input
              type="text"
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
            />
          </div>

          <Card className="bg-accent/50">
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-3">Intelligence de Stock</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantité Restante Actuelle :</span>
                  <span className="font-bold text-destructive">-1,000 kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quantité Restante Après Achat :</span>
                  <span className="font-bold text-success">200 kg</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <h4 className="font-semibold mb-3">Calcul automatique</h4>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Coût total :</span>
                <span className="text-2xl font-bold">1,200 DH</span>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3 pt-4">
            <Button className="flex-1" onClick={() => onOpenChange(false)}>
              Créer la commande
            </Button>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SupplierOrderModal;
