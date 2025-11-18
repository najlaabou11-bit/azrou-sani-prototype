import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const FinishedProductsStock = () => {
  const products = [
    {
      name: "Cement Bags (50kg)",
      available: "500 unités",
      allocated: "620 unités",
      remaining: "-120 unités",
      lastUpdate: "17/11/2025 à 23:07",
      status: "Réapprovisionnement requis",
      statusType: "warning",
    },
    {
      name: "Concrete Blocks",
      available: "2,000 unités",
      allocated: "0 unités",
      remaining: "2,000 unités",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
    {
      name: "Sand (Bulk)",
      available: "50 unités",
      allocated: "0 unités",
      remaining: "50 unités",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">Stock Produits Finis</h3>
        <p className="text-sm text-muted-foreground">
          Disponibilité en temps réel des produits finis
        </p>
      </div>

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
            {products.map((product, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-medium">{product.name}</TableCell>
                <TableCell className="text-info font-medium">{product.available}</TableCell>
                <TableCell className="text-warning font-medium">{product.allocated}</TableCell>
                <TableCell className={product.remaining.startsWith("-") ? "text-destructive font-medium" : "text-success font-medium"}>
                  {product.remaining}
                </TableCell>
                <TableCell className="text-muted-foreground">{product.lastUpdate}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      product.statusType === "success"
                        ? "bg-success/10 text-success border-success/20"
                        : "bg-destructive/10 text-destructive border-destructive/20"
                    }
                  >
                    {product.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default FinishedProductsStock;
