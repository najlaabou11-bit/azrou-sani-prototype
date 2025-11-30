import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Plus, Edit, Trash2 } from "lucide-react";
import { productsStore } from "@/state/productsStore";
import { useStore } from "@/state/hooks";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ProductionFormula } from "@/domain/models";
import EditFormulaModal from "@/components/modals/EditFormulaModal";
import NewFormulaModal from "@/components/modals/NewFormulaModal";
import { toast } from "sonner";
// Using productsStore instead of direct domain imports

const ProductionFormulas = () => {
  const state = useStore(productsStore);
  const [editing, setEditing] = useState<ProductionFormula | null>(null);
  const [openEdit, setOpenEdit] = useState(false);
  const [openNew, setOpenNew] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ProductionFormula | null>(null);

  useEffect(() => {
    // Load formulas on mount
    productsStore.loadFormulas();
    productsStore.loadProducts();
  }, []);

  const getProductName = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    return product?.name || productId;
  };

  const getProductUnit = (productId: string) => {
    const product = state.products.find((p) => p.id === productId);
    if (product?.unit === "piece") return "par pièce";
    if (product?.unit === "m3") return "par m³";
    if (product?.unit === "poutrelle") return "par poutrelle";
    return product?.unit || "";
  };

  // Determine products without formulas
  const usedIds = state.formulas.map((f) => f.productId);
  const availableProducts = state.products.filter((p) => !usedIds.includes(p.id));

  if (state.loading && state.formulas.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Chargement des formules...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Formules de production</h3>
          <p className="text-sm text-muted-foreground">
            Gérer les formules de production (nomenclature) pour chaque produit fini
          </p>
        </div>
        <Button className="gap-2" onClick={() => setOpenNew(true)}>
          <Plus className="w-4 h-4" />
          Nouvelle formule
        </Button>
      </div>

      {state.error && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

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
            {state.formulas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                  Aucune formule de production
                </TableCell>
              </TableRow>
            ) : (
              state.formulas.map((formula) => (
                <TableRow key={formula.productId}>
                  <TableCell className="font-medium">{getProductName(formula.productId)}</TableCell>
                  <TableCell className="text-muted-foreground">{getProductUnit(formula.productId)}</TableCell>
                  <TableCell>{formula.cementKgPerUnit}</TableCell>
                  <TableCell>{formula.sandM3PerUnit}</TableCell>
                  <TableCell>{formula.gravelM3PerUnit}</TableCell>
                  <TableCell>{formula.waterLPerUnit}</TableCell>
                  <TableCell>{formula.petrolLPerUnit}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2"
                        onClick={() => {
                          setEditing(formula);
                          setOpenEdit(true);
                        }}
                      >
                        <Edit className="w-3 h-3" />
                        Modifier
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-2 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(formula)}
                      >
                        <Trash2 className="w-3 h-3" />
                        Supprimer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* New Formula Modal */}
      <NewFormulaModal
        open={openNew}
        onOpenChange={setOpenNew}
        productsWithoutFormula={availableProducts}
        onSave={async (values) => {
          await productsStore.createFormula(values);
          setOpenNew(false);
        }}
      />

      {/* Edit Formula Modal */}
      <EditFormulaModal
        open={openEdit}
        formula={editing}
        onOpenChange={setOpenEdit}
        onSave={async (updates) => {
          if (!editing) return;
          await productsStore.updateFormula(editing.productId, updates);
          setOpenEdit(false);
          setEditing(null);
        }}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer la formule</DialogTitle>
            <DialogDescription>
              Voulez-vous supprimer cette formule ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await productsStore.deleteFormula(deleteTarget.productId);
                  toast.success("Formule supprimée avec succès");
                  setDeleteTarget(null);
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Erreur lors de la suppression");
                }
              }}
            >
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProductionFormulas;
