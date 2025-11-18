import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const RawMaterialsStock = () => {
  const materials = [
    {
      name: "Ciment",
      available: "5,000 kg",
      allocated: "6,000 kg",
      remaining: "-1,000 kg",
      threshold: "2,000 kg",
      lastUpdate: "17/11/2025 à 23:07",
      status: "Réapprovisionnement requis",
      statusType: "warning",
    },
    {
      name: "Sable",
      available: "8,000 m³",
      allocated: "0 m³",
      remaining: "8,000 m³",
      threshold: "3,000 m³",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
    {
      name: "Gravier",
      available: "6,500 m³",
      allocated: "0 m³",
      remaining: "6,500 m³",
      threshold: "2,500 m³",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
    {
      name: "Eau",
      available: "10,000 L",
      allocated: "0 L",
      remaining: "10,000 L",
      threshold: "5,000 L",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
    {
      name: "Pétrel",
      available: "3,000 kg",
      allocated: "0 kg",
      remaining: "3,000 kg",
      threshold: "1,000 kg",
      lastUpdate: "17/11/2025 à 23:06",
      status: "Stock bon",
      statusType: "success",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">Stock Matières Premières</h3>
        <p className="text-sm text-muted-foreground">
          Disponibilité des matières premières
        </p>
      </div>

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
            {materials.map((material, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-medium">{material.name}</TableCell>
                <TableCell className="text-success font-medium">{material.available}</TableCell>
                <TableCell className="text-warning font-medium">{material.allocated}</TableCell>
                <TableCell className={material.remaining.startsWith("-") ? "text-destructive font-medium" : "text-success font-medium"}>
                  {material.remaining}
                </TableCell>
                <TableCell className="text-muted-foreground">{material.threshold}</TableCell>
                <TableCell className="text-muted-foreground">{material.lastUpdate}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      material.statusType === "success"
                        ? "bg-success/10 text-success border-success/20"
                        : "bg-warning/10 text-warning border-warning/20"
                    }
                  >
                    {material.status}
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

export default RawMaterialsStock;
