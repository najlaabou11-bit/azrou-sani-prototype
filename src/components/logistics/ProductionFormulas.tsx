import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Edit, Trash2 } from "lucide-react";

const ProductionFormulas = () => {
  const formulas = [
    {
      product: "Hourdi",
      unit: "par pièce",
      cement: "6",
      sand: "0.010",
      gravel: "0.015",
      water: "3",
      petrol: "0.02",
    },
    {
      product: "Béton",
      unit: "par m³",
      cement: "320",
      sand: "0.50",
      gravel: "0.70",
      water: "180",
      petrol: "0.10",
    },
    {
      product: "Poutrelle",
      unit: "par poutrelle",
      cement: "25",
      sand: "0.035",
      gravel: "0.050",
      water: "15",
      petrol: "0.05",
    },
    {
      product: "Brique",
      unit: "par pièce",
      cement: "3",
      sand: "0.006",
      gravel: "0.008",
      water: "2",
      petrol: "0.015",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Formules de production</h3>
          <p className="text-sm text-muted-foreground">
            Gérer les formules de production (nomenclature) pour chaque produit fini
          </p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Nouvelle formule
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Produit</TableHead>
              <TableHead>Unité</TableHead>
              <TableHead>Ciment (kg)</TableHead>
              <TableHead>Sable (m³)</TableHead>
              <TableHead>Gravier (m³)</TableHead>
              <TableHead>Eau (L)</TableHead>
              <TableHead>Pétrel (L)</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {formulas.map((formula, idx) => (
              <TableRow key={idx}>
                <TableCell className="font-medium">{formula.product}</TableCell>
                <TableCell className="text-muted-foreground">{formula.unit}</TableCell>
                <TableCell>{formula.cement}</TableCell>
                <TableCell>{formula.sand}</TableCell>
                <TableCell>{formula.gravel}</TableCell>
                <TableCell>{formula.water}</TableCell>
                <TableCell>{formula.petrol}</TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="gap-2">
                      <Edit className="w-3 h-3" />
                      Modifier
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2 text-destructive hover:text-destructive">
                      <Trash2 className="w-3 h-3" />
                      Supprimer
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ProductionFormulas;
