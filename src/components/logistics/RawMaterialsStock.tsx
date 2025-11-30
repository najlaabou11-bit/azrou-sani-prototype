import { useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { stockStore } from "@/state/stockStore";
import { materialsStore } from "@/state/materialsStore";
import { useStore } from "@/state/hooks";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const RawMaterialsStock = () => {
  const stockState = useStore(stockStore);
  const materialsState = useStore(materialsStore);

  useEffect(() => {
    // Load data on mount
    stockStore.loadStockLevels();
    materialsStore.loadMaterials();
  }, []);

  // Get raw materials stock levels
  const rawMaterialsStock = (stockState.stockLevels || []).filter((s) => s.itemType === "raw");

  // Match with materials to get names
  const materialsWithStock = rawMaterialsStock.map((stock) => {
    const material = (materialsState.materials || []).find((m) => m.id === stock.itemId);
    return {
      ...stock,
      name: material?.name || stock.itemId,
      unit: material?.unit || "",
    };
  });

  const formatQuantity = (qty: number, unit: string) => {
    const formatted = qty.toLocaleString();
    if (unit === "kg") return `${formatted} kg`;
    if (unit === "m3") return `${formatted} m³`;
    if (unit === "L") return `${formatted} L`;
    return `${formatted} ${unit}`;
  };

  const getStatus = (stock: typeof materialsWithStock[0]) => {
    // Calculate remaining quantity: available_quantity - allocated_quantity
    const remaining = stock.availableQty - stock.allocatedQty;
    const threshold = stock.minThreshold || 0;
    
    // Status rules:
    // - If remaining > threshold → "Stock bon"
    // - If 0 < remaining <= threshold → "Faible"
    // - If remaining <= 0 → "Insuffisant" / "Achat requis"
    if (remaining <= 0) {
      return { text: "Achat requis", type: "destructive" };
    }
    if (remaining > 0 && remaining <= threshold) {
      return { text: "Faible", type: "warning" };
    }
    return { text: "Stock bon", type: "success" };
  };

  if (stockState.loading && materialsWithStock.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Chargement du stock...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">Stock Matières Premières</h3>
        <p className="text-sm text-muted-foreground">
          Disponibilité des matières premières
        </p>
      </div>

      {(stockState.error || materialsState.error) && (
        <Alert variant="destructive">
          <AlertDescription>
            {stockState.error || materialsState.error}
          </AlertDescription>
        </Alert>
      )}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Matière Première</TableHead>
              <TableHead>Quantité Disponible</TableHead>
              <TableHead>Quantité Allouée</TableHead>
              <TableHead>Quantité Restante Après Production</TableHead>
              <TableHead>Seuil Minimum</TableHead>
              <TableHead>Dernière mise à jour</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {materialsWithStock.map((material) => {
              const remaining = material.availableQty - material.allocatedQty;
              const status = getStatus(material);
              
              return (
                <TableRow key={material.itemId}>
                  <TableCell className="font-medium">{material.name}</TableCell>
                  <TableCell className="text-success font-medium">
                    {formatQuantity(material.availableQty, material.unit)}
                  </TableCell>
                  <TableCell className="text-warning font-medium">
                    {formatQuantity(material.allocatedQty, material.unit)}
                  </TableCell>
                  <TableCell
                    className={
                      remaining < 0
                        ? "text-destructive font-medium"
                        : "text-success font-medium"
                    }
                  >
                    {formatQuantity(remaining, material.unit)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {material.minThreshold
                      ? formatQuantity(material.minThreshold, material.unit)
                      : "—"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date().toLocaleDateString("fr-FR")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        status.type === "success"
                          ? "bg-success/10 text-success border-success/20"
                          : status.type === "warning"
                          ? "bg-warning/10 text-warning border-warning/20"
                          : "bg-destructive/10 text-destructive border-destructive/20"
                      }
                    >
                      {status.text}
                    </Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default RawMaterialsStock;
