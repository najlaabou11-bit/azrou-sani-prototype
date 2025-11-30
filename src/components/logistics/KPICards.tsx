import { useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Package, Truck, Clock, AlertTriangle } from "lucide-react";
import { orderStore } from "@/state/orderStore";
import { stockStore } from "@/state/stockStore";
import { useStore } from "@/state/hooks";

const KPICards = () => {
  const orderState = useStore(orderStore);
  const stockState = useStore(stockStore);

  useEffect(() => {
    // Load data on mount
    orderStore.loadOrders();
    stockStore.loadStockLevels();
  }, []);

  // Calculate KPIs from state
  const activeOrders = (orderState.orders || []).filter(
    (order) => order.deliveryStatus !== "Livrée"
  ).length;

  const readyForDelivery = (orderState.orders || []).filter(
    (order) => order.deliveryStatus === "Prête"
  ).length;

  const inDelivery = (orderState.orders || []).filter(
    (order) => order.deliveryStatus === "En attente"
  ).length;

  const lowRawMaterials = (stockState.stockLevels || []).filter((stock) => {
    if (stock.itemType !== "raw") return false;
    const remaining = stock.availableQty - stock.allocatedQty;
    const threshold = stock.minThreshold || 0;
    return remaining < threshold;
  }).length;

  const kpis = [
    {
      title: "Commandes actives",
      value: activeOrders.toString(),
      icon: Package,
      color: "text-blue-600",
    },
    {
      title: "Prêtes pour expédition",
      value: readyForDelivery.toString(),
      icon: Truck,
      color: "text-green-600",
    },
    {
      title: "En cours de livraison",
      value: inDelivery.toString(),
      icon: Clock,
      color: "text-orange-600",
    },
    {
      title: "Matières premières faibles",
      value: lowRawMaterials.toString(),
      icon: AlertTriangle,
      color: "text-red-600",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {kpis.map((kpi, idx) => (
        <Card key={idx}>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">{kpi.title}</p>
                <p className="text-3xl font-bold">{kpi.value}</p>
              </div>
              <div className={`p-2 rounded-lg bg-accent ${kpi.color}`}>
                <kpi.icon className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default KPICards;
