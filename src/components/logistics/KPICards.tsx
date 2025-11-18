import { Card, CardContent } from "@/components/ui/card";
import { Package, Truck, Clock, AlertTriangle } from "lucide-react";

const KPICards = () => {
  const kpis = [
    {
      title: "Commandes actives",
      value: "3",
      icon: Package,
      color: "text-blue-600",
    },
    {
      title: "Prêtes pour expédition",
      value: "1",
      icon: Truck,
      color: "text-green-600",
    },
    {
      title: "En cours de livraison",
      value: "1",
      icon: Clock,
      color: "text-orange-600",
    },
    {
      title: "Matières premières faibles",
      value: "0",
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
