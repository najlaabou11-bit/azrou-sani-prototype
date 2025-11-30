import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, Plus } from "lucide-react";
import { supplierOrderStore } from "@/state/supplierOrderStore";
import { useStore } from "@/state/hooks";
import { materialsStore } from "@/state/materialsStore";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import SupplierOrderModal from "@/components/modals/SupplierOrderModal";

const SupplierOrdersTable = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const supplierOrderState = useStore(supplierOrderStore);
  const materialsState = useStore(materialsStore);

  useEffect(() => {
    // Load supplier orders, suppliers, and materials on mount
    supplierOrderStore.loadOrders();
    supplierOrderStore.loadSuppliers();
    materialsStore.loadMaterials();
  }, []);

  const getMaterialName = (materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    return material?.name || materialId;
  };

  const getSupplierName = (supplierId: string) => {
    const supplier = (supplierOrderState.suppliers || []).find((s) => s.id === supplierId);
    return supplier?.name || supplierId;
  };

  const formatQuantity = (qty: number, materialId: string) => {
    const material = (materialsState.materials || []).find((m) => m.id === materialId);
    const unit = material?.unit || "";
    return `${qty.toLocaleString()} ${unit}`;
  };

  const getStatusVariant = (status: string) => {
    if (status === "En attente") return "outline";
    if (status === "Livré" || status === "Validé") return "default";
    if (status === "Rejeté") return "destructive";
    return "secondary";
  };

  // Filter orders by search query
  const filteredOrders = (supplierOrderState.supplierOrders || []).filter((order) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const materialName = getMaterialName(order.rawMaterialId).toLowerCase();
    const supplierName = getSupplierName(order.supplierId).toLowerCase();
    return (
      order.id.toLowerCase().includes(query) ||
      materialName.includes(query) ||
      supplierName.includes(query)
    );
  });

  if (supplierOrderState.loading && filteredOrders.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Chargement des commandes fournisseurs...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Commandes Fournisseurs</h3>
          <p className="text-sm text-muted-foreground">
            Gérer les commandes de matières premières aux fournisseurs
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Nouvelle commande MP
        </Button>
      </div>

      {supplierOrderState.error && (
        <Alert variant="destructive">
          <AlertDescription>{supplierOrderState.error}</AlertDescription>
        </Alert>
      )}

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher des commandes fournisseurs…"
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Fournisseur</TableHead>
              <TableHead>Matière Première</TableHead>
              <TableHead>Quantité Commandée</TableHead>
              <TableHead>Prix Unitaire</TableHead>
              <TableHead>Date Livraison</TableHead>
              <TableHead>Statut Livraison</TableHead>
              <TableHead>Statut Qualité</TableHead>
              <TableHead>Quantité Reçue Nette</TableHead>
              <TableHead>Coût Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                  {supplierOrderState.loading
                    ? "Chargement..."
                    : "Aucune commande fournisseur"}
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => {
                const totalCost = order.quantityOrdered * order.unitPrice;
                return (
                  <TableRow key={order.id}>
                    <TableCell className="font-medium">{order.id}</TableCell>
                    <TableCell>{getSupplierName(order.supplierId)}</TableCell>
                    <TableCell>{getMaterialName(order.rawMaterialId)}</TableCell>
                    <TableCell>{formatQuantity(order.quantityOrdered, order.rawMaterialId)}</TableCell>
                    <TableCell>{order.unitPrice.toFixed(2)} DH</TableCell>
                    <TableCell>
                      {order.expectedDeliveryDate
                        ? new Date(order.expectedDeliveryDate).toLocaleDateString("fr-FR")
                        : "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(order.statusLivraison)}>
                        {order.statusLivraison}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(order.statusQuality)}>
                        {order.statusQuality}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {order.statusQuality === "Validé" 
                        ? formatQuantity(order.netReceived, order.rawMaterialId)
                        : "–"}
                    </TableCell>
                    <TableCell className="font-medium">{totalCost.toLocaleString()} DH</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <SupplierOrderModal open={modalOpen} onOpenChange={setModalOpen} />
    </div>
  );
};

export default SupplierOrdersTable;

