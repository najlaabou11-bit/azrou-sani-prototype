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
import { productsStore } from "@/state/productsStore";
import { useStore } from "@/state/hooks";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const FinishedProductsStock = () => {
  const stockState = useStore(stockStore);
  const productsState = useStore(productsStore);

  useEffect(() => {
    // Load data on mount
    stockStore.loadStockLevels();
    productsStore.loadProducts();
  }, []);

  // Get finished goods stock levels
  const finishedGoodsStock = (stockState.stockLevels || []).filter((s) => s.itemType === "finished");

  // Match with products to get names
  const productsWithStock = finishedGoodsStock.map((stock) => {
    const product = (productsState.products || []).find((p) => p.id === stock.itemId);
    return {
      ...stock,
      name: product?.name || stock.itemId,
      unit: product?.unit || "",
    };
  });

  const formatQuantity = (qty: number, unit: string) => {
    const formatted = qty.toLocaleString();
    if (unit === "piece") return `${formatted} pièces`;
    if (unit === "m3") return `${formatted} m³`;
    if (unit === "poutrelle") return `${formatted} poutrelles`;
    return `${formatted} ${unit}`;
  };

  const getStatus = (stock: typeof productsWithStock[0]) => {
    // Calculate remaining quantity: available_quantity - allocated_quantity
    const remaining = stock.availableQty - stock.allocatedQty;
    // Status rule: remaining_quantity <= 0 → "Production requise", remaining_quantity > 0 → "Stock bon"
    if (remaining < 0) {
      return { text: "Production requise", type: "warning" };
    }
    return { text: "Stock bon", type: "success" };
  };

  if (stockState.loading && productsWithStock.length === 0) {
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
        <h3 className="text-xl font-semibold">Stock Produits Finis</h3>
        <p className="text-sm text-muted-foreground">
          Disponibilité en temps réel des produits finis
        </p>
      </div>

      {(stockState.error || productsState.error) && (
        <Alert variant="destructive">
          <AlertDescription>
            {stockState.error || productsState.error}
          </AlertDescription>
        </Alert>
      )}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produit</TableHead>
              <TableHead>Quantité Disponible</TableHead>
              <TableHead>Quantité Allouée</TableHead>
              <TableHead>Quantité Restante Après Livraison</TableHead>
              <TableHead>Dernière mise à jour</TableHead>
              <TableHead>Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productsWithStock.map((product) => {
              // Calculate remaining quantity automatically: available_quantity - allocated_quantity
              const remaining = product.availableQty - product.allocatedQty;
              const status = getStatus(product);

              return (
                <TableRow key={product.itemId}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell className="text-info font-medium">
                    {formatQuantity(product.availableQty, product.unit)}
                  </TableCell>
                  <TableCell className="text-warning font-medium">
                    {formatQuantity(product.allocatedQty, product.unit)}
                  </TableCell>
                  <TableCell
                    className={
                      remaining < 0
                        ? "text-destructive font-medium"
                        : "text-success font-medium"
                    }
                  >
                    {formatQuantity(remaining, product.unit)}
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

export default FinishedProductsStock;
