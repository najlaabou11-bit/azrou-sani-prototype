import { useState } from "react";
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

const ClientOrdersTable = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const orders = [
    {
      id: "ORD003",
      client: "Projet Grand Atlas",
      product: "Sand (Bulk)",
      quantity: "50 Tonnes",
      amount: "7,500 DH",
      productionStatus: "N/A",
      rawMaterialStatus: "OK",
      deliveryStatus: "Out for Delivery",
      driver: "—",
    },
    {
      id: "ORD002",
      client: "Bâtiment Plus",
      product: "Concrete Blocks",
      quantity: "2000 Tonnes",
      amount: "16,000 DH",
      productionStatus: "Production requise",
      rawMaterialStatus: "Insuffisant",
      deliveryStatus: "Pending",
      driver: "—",
    },
    {
      id: "ORD001",
      client: "Construction Maroc Ltd",
      product: "Cement Bags (50kg)",
      quantity: "500 Tonnes",
      amount: "47,500 DH",
      productionStatus: "N/A",
      rawMaterialStatus: "OK",
      deliveryStatus: "Ready for Delivery",
      driver: "Ibrahim Hassan",
    },
  ];

  const getStatusVariant = (status: string) => {
    if (status === "N/A") return "secondary";
    if (status === "OK" || status === "Stock bon") return "default";
    if (status.includes("Production") || status.includes("Pending")) return "outline";
    if (status.includes("Insuffisant") || status.includes("Réapprovision")) return "outline";
    if (status.includes("Out for") || status.includes("Ready")) return "default";
    return "secondary";
  };

  const getStatusColor = (status: string) => {
    if (status === "N/A") return "bg-secondary text-secondary-foreground";
    if (status === "OK") return "bg-success/10 text-success border-success/20";
    if (status.includes("Production")) return "bg-warning/10 text-warning border-warning/20";
    if (status.includes("Insuffisant")) return "bg-warning/10 text-warning border-warning/20";
    if (status.includes("Out for")) return "bg-info/10 text-info border-info/20";
    if (status.includes("Pending")) return "bg-warning/10 text-warning border-warning/20";
    if (status.includes("Ready")) return "bg-success/10 text-success border-success/20";
    return "";
  };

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
          <Button className="gap-2">
            <Plus className="w-4 h-4" />
            Nouvelle commande
          </Button>
        </div>
      </div>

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
            {orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-medium">{order.id}</TableCell>
                <TableCell>{order.client}</TableCell>
                <TableCell>{order.product}</TableCell>
                <TableCell>{order.quantity}</TableCell>
                <TableCell>{order.amount}</TableCell>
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
                  <Badge variant={getStatusVariant(order.deliveryStatus)} className={getStatusColor(order.deliveryStatus)}>
                    {order.deliveryStatus}
                  </Badge>
                </TableCell>
                <TableCell className="text-info">{order.driver}</TableCell>
                <TableCell>
                  <Button variant="outline" size="sm">
                    Modifier
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ClientOrdersTable;
