import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const CEO = () => {
  const kpis = [
    { title: "Chiffre d'affaires mensuel", value: "285,000 DH" },
    { title: "Marge brute estimée", value: "112,000 DH" },
    { title: "Commandes actives", value: "7" },
    { title: "Clients en retard de paiement", value: "3" },
  ];

  const topClients = [
    { client: "Société Bâtiment A", revenue: "156,000 DH", orders: "12", lastOrder: "2025-11-22" },
    { client: "Entreprise Construction B", revenue: "142,000 DH", orders: "9", lastOrder: "2025-11-28" },
    { client: "Travaux Publics C", revenue: "98,000 DH", orders: "7", lastOrder: "2025-11-20" },
    { client: "Projet Immobilier D", revenue: "87,000 DH", orders: "5", lastOrder: "2025-11-25" },
    { client: "Construction Moderne E", revenue: "64,000 DH", orders: "4", lastOrder: "2025-11-18" },
  ];

  const topProducts = [
    { product: "Béton", quantity: "145 m³", revenue: "185,000 DH" },
    { product: "Hourdi", quantity: "2,450 pièces", revenue: "122,500 DH" },
    { product: "Poutrelle", quantity: "385 poutrelles", revenue: "96,250 DH" },
    { product: "Brique", quantity: "8,200 pièces", revenue: "82,000 DH" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Direction</h1>
          <p className="text-muted-foreground">
            Vue d'ensemble des performances et indicateurs clés
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          {kpis.map((kpi, idx) => (
            <Card key={idx}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {kpi.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{kpi.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Top Clients</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client</TableHead>
                  <TableHead>Chiffre d'affaires (sur 12 derniers mois)</TableHead>
                  <TableHead>Nombre de commandes</TableHead>
                  <TableHead>Dernière commande</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topClients.map((client, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{client.client}</TableCell>
                    <TableCell className="font-medium text-primary">{client.revenue}</TableCell>
                    <TableCell>{client.orders}</TableCell>
                    <TableCell className="text-muted-foreground">{client.lastOrder}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Produits les plus vendus</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Produit</TableHead>
                  <TableHead>Quantité vendue</TableHead>
                  <TableHead>CA généré</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topProducts.map((product, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{product.product}</TableCell>
                    <TableCell>{product.quantity}</TableCell>
                    <TableCell className="font-medium text-primary">{product.revenue}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default CEO;
