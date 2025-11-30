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
import { Search, Download, Plus } from "lucide-react";
import { stockStore } from "@/state/stockStore";
import { orderStore } from "@/state/orderStore";
import { useStore } from "@/state/hooks";
import { productsStore } from "@/state/productsStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import ClientOrderModal from "@/components/modals/ClientOrderModal";
import * as stockService from "@/services/stockService";
import { ClientOrder } from "@/domain/models";
import { supabase } from "@/lib/supabase";

const ClientOrdersTable = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [orderToEdit, setOrderToEdit] = useState<ClientOrder | null>(null);
  const [confirmDeliverOpen, setConfirmDeliverOpen] = useState(false);
  const [orderBeingDelivered, setOrderBeingDelivered] = useState<ClientOrder | null>(null);
  const orderState = useStore(orderStore);
  const productsState = useStore(productsStore);
  const stockState = useStore(stockStore);

  useEffect(() => {
    // Load orders and products on mount
    orderStore.loadOrders();
    productsStore.loadProducts();
    stockStore.loadStockLevels();
  }, []);

  const getProductName = (productId: string) => {
    const product = (productsState.products || []).find((p) => p.id === productId);
    return product?.name || productId;
  };

  const formatQuantity = (quantity: number, productId: string) => {
    const product = (productsState.products || []).find((p) => p.id === productId);
    const unit = product?.unit === "piece" ? "pièces" : product?.unit === "m3" ? "m³" : product?.unit || "";
    return `${quantity.toLocaleString()} ${unit}`;
  };

  const getStatusVariant = (status: string) => {
    if (status === "N/A") return "secondary";
    if (status === "Suffisant" || status === "Stock bon" || status === "Prêt") return "default";
    if (status === "Production requise" || status === "En attente") return "outline";
    if (status === "Insuffisant" || status.includes("Réapprovision")) return "destructive";
    if (status === "Livrée") return "default";
    return "secondary";
  };

  const getStatusColor = (status: string) => {
    if (status === "N/A") return "bg-secondary text-secondary-foreground";
    if (status === "Suffisant" || status === "Prêt") return "bg-success/10 text-success border-success/20";
    if (status === "Production requise") return "bg-warning/10 text-warning border-warning/20";
    if (status === "Insuffisant") return "bg-destructive/10 text-destructive border-destructive/20";
    if (status === "Livrée") return "bg-info/10 text-info border-info/20";
    return "";
  };

  // Check if order can be edited/deleted
  const canModifyOrder = (order: ClientOrder) => {
    const status = order.deliveryStatus as string;
    return status !== "En cours de livraison" && status !== "Livrée";
  };

  // --- Delivery UI helpers ---
  // Determine whether the order can be delivered (show dropdown) or must show "En attente".
  const isDeliveryBlocked = (order: typeof orderState.orders[0]) => {
    // If production status indicates production is required or ongoing → blocked
    const prodBlocked =
      order.productionStatus === "Production requise" ||
      order.productionStatus === "En production";

    // Find finished goods stock for this product
    const stock = (stockState.stockLevels || []).find(
      (s) => s.itemId === order.productId && s.itemType === "finished"
    );

    const remaining = stock ? Number(stock.availableQty ?? 0) - Number(stock.allocatedQty ?? 0) : 0;
    const missing = remaining < 0 ? Math.abs(remaining) : 0;

    // If any missing finished goods OR production is blocked → delivery blocked
    return prodBlocked || missing > 0;
  };

  // Delivery dropdown options (exact strings)
  const DELIVERY_OPTIONS = [
    "Prêt pour la livraison",
    "En cours de livraison",
    "Livrée",
  ];

  // Map delivery status for dropdown display (handle legacy values)
  const mapDeliveryStatusForDropdown = (status: string | undefined): string => {
    if (!status || status === "En attente") return "Prêt pour la livraison";
    if (status === "Prête") return "Prêt pour la livraison";
    // If status already matches one of our options, return as-is
    if (DELIVERY_OPTIONS.includes(status)) return status;
    return "Prêt pour la livraison";
  };

  const handleDeliveryChange = async (orderId: string, value: string, order: ClientOrder) => {
    try {
      // If selecting "Livrée", show confirmation modal
      if (value === "Livrée") {
        setOrderBeingDelivered(order);
        setConfirmDeliverOpen(true);
        return;
      }

      let updates: any = { deliveryStatus: value };

      // If delivery started, optionally collect driver name (simple prompt for now)
      if (value === "En cours de livraison") {
        const driver = window.prompt("Nom du chauffeur (optionnel) :");
        if (driver !== null) {
          updates.driverName = driver.trim() === "" ? undefined : driver.trim();
        }
      }

      await orderStore.updateOrder(orderId, updates);
      // refresh orders so table shows latest value
      await orderStore.loadOrders();
    } catch (err) {
      console.error("[ClientOrdersTable] Failed to update delivery status:", err);
      // If you use a toast system, you can show an error here (kept silent to avoid changing UX)
    }
  };

  const confirmDelivery = async () => {
    if (!orderBeingDelivered) return;

    const order = orderBeingDelivered;
    try {
      // 1. Deduct finished stock
      const stock = await stockService.getStockLevelByItemId(order.productId);
      if (!stock || stock.itemType !== "finished") {
        throw new Error(`Stock not found for product ${order.productId}`);
      }

      const newAvailable = stock.availableQty - order.quantity;
      const newAllocated = stock.allocatedQty - order.quantity;

      await stockService.updateStockLevel(order.productId, {
        availableQty: newAvailable,
        allocatedQty: newAllocated,
      });

      // 2. Update order to Livrée
      await orderStore.updateOrder(order.id, { deliveryStatus: "Livrée" });

      await supabase.from("billing_ready_client").insert({
        order_id: order.id,
        client_id: (order as any).clientId || null,
        client_name: order.clientName,
        delivered_at: new Date().toISOString(),
        montant_brut: order.amount,
        notes: (order as any).notes || null,
        validated: false
      });

      // 3. Refresh both stores
      await stockStore.loadStockLevels();
      await orderStore.loadOrders();

      // 4. Close modal
      setConfirmDeliverOpen(false);
      setOrderBeingDelivered(null);
    } catch (err) {
      console.error("[ClientOrdersTable] Failed to confirm delivery:", err);
      alert("Erreur lors de la confirmation de livraison. Veuillez réessayer.");
    }
  };

  const filteredOrders = (orderState.orders || []).filter((order) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      order.id.toLowerCase().includes(searchLower) ||
      order.clientName.toLowerCase().includes(searchLower) ||
      getProductName(order.productId).toLowerCase().includes(searchLower)
    );
  });

  if (orderState.loading && orderState.orders.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Chargement des commandes...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold">Commandes Clients</h3>
          <p className="text-sm text-muted-foreground">
            Gérer et suivre toutes les commandes clients
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Exporter
          </Button>
          <Button className="gap-2" onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Nouvelle commande
          </Button>
        </div>
      </div>

      <ClientOrderModal open={modalOpen} onOpenChange={setModalOpen} />
      <ClientOrderModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        orderToEdit={orderToEdit}
        onSave={() => {
          orderStore.loadOrders();
          setEditModalOpen(false);
          setOrderToEdit(null);
        }}
      />

      {/* Delivery Confirmation Modal */}
      <Dialog open={confirmDeliverOpen} onOpenChange={(open) => {
        if (!open) {
          setConfirmDeliverOpen(false);
          setOrderBeingDelivered(null);
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer la livraison</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir marquer cette commande comme livrée ? 
              Cette action est définitive.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setConfirmDeliverOpen(false);
                setOrderBeingDelivered(null);
              }}
            >
              Annuler
            </Button>
            <Button onClick={confirmDelivery}>
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {orderState.error && (
        <Alert variant="destructive">
          <AlertDescription>{orderState.error}</AlertDescription>
        </Alert>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher des commandes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID Commande</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Produit</TableHead>
              <TableHead>Quantité</TableHead>
              <TableHead>Montant</TableHead>
              <TableHead>Statut Production</TableHead>
              <TableHead>Statut Matières Premières</TableHead>
              <TableHead>Statut Livraison</TableHead>
              <TableHead>Chauffeur</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                  {searchQuery ? "Aucune commande trouvée" : "Aucune commande"}
                </TableCell>
              </TableRow>
            ) : (
              filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{order.clientName}</TableCell>
                  <TableCell>{getProductName(order.productId)}</TableCell>
                  <TableCell>{formatQuantity(order.quantity, order.productId)}</TableCell>
                  <TableCell>{order.amount.toLocaleString()} DH</TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(order.productionStatus)} className={getStatusColor(order.productionStatus)}>
                      {order.productionStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusVariant(order.rawMaterialStatus)} className={getStatusColor(order.rawMaterialStatus)}>
                      {order.rawMaterialStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {isDeliveryBlocked(order) ? (
                      // When delivery blocked: show plain badge "En attente"
                      <Badge variant="outline" className={getStatusColor("En attente")}>
                        En attente
                      </Badge>
                    ) : order.deliveryStatus === "Livrée" ? (
                      // When delivered: show locked badge
                      <Badge variant="default" className={getStatusColor("Livrée")}>
                        Livrée
                      </Badge>
                    ) : (
                      // Delivery allowed: show dropdown with exactly the three choices
                      <Select
                        value={mapDeliveryStatusForDropdown(order.deliveryStatus)}
                        onValueChange={(val) => handleDeliveryChange(order.id, val, order)}
                      >
                        <SelectTrigger className="w-48">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DELIVERY_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                  <TableCell className="text-info">{order.driverName || "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={!canModifyOrder(order)}
                        onClick={() => {
                          setOrderToEdit(order);
                          setEditModalOpen(true);
                        }}
                      >
                        Modifier
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={!canModifyOrder(order)}
                        onClick={() => {
                          if (window.confirm("Voulez-vous vraiment supprimer cette commande ?")) {
                            orderStore.deleteOrder(order.id).then(() => orderStore.loadOrders());
                          }
                        }}
                      >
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
    </div>
  );
};

export default ClientOrdersTable;
