import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus } from "lucide-react";

const Inventory = () => {
  const [activeTab, setActiveTab] = useState("raw-materials");

  const rawMaterials = [
    { name: "Ciment", available: "2,500 kg", allocated: "1,500 kg", remaining: "1,000 kg", threshold: "500 kg", status: "Stock bon" },
    { name: "Sable", available: "15 m³", allocated: "8 m³", remaining: "7 m³", threshold: "5 m³", status: "Stock bon" },
    { name: "Gravier", available: "12 m³", allocated: "6 m³", remaining: "6 m³", threshold: "5 m³", status: "Stock bon" },
    { name: "Eau", available: "5,000 L", allocated: "2,000 L", remaining: "3,000 L", threshold: "1,000 L", status: "Stock bon" },
    { name: "Pétrel", available: "200 L", allocated: "150 L", remaining: "50 L", threshold: "100 L", status: "Réapprovisionnement requis" },
  ];

  const finishedGoods = [
    { product: "Hourdi", available: "850 pièces", allocated: "200 pièces", remaining: "650 pièces", status: "Stock bon" },
    { product: "Béton", available: "25 m³", allocated: "10 m³", remaining: "15 m³", status: "Stock bon" },
    { product: "Poutrelle", available: "120 poutrelles", allocated: "40 poutrelles", remaining: "80 poutrelles", status: "Stock bon" },
    { product: "Brique", available: "3,500 pièces", allocated: "1,200 pièces", remaining: "2,300 pièces", status: "Réapprovisionnement requis" },
  ];

  const supplierOrders = [
    { id: "FRN001", supplier: "Cimenterie Atlas", material: "Ciment", quantity: "5,000 kg", received: "0 kg", date: "2025-12-01", deliveryStatus: "En attente", qualityStatus: "N/A", cost: "25,000 DH" },
    { id: "FRN002", supplier: "Carrière du Nord", material: "Gravier", quantity: "20 m³", received: "20 m³", date: "2025-11-25", deliveryStatus: "Livré", qualityStatus: "En attente", cost: "18,000 DH" },
    { id: "FRN003", supplier: "Sablière Sud", material: "Sable", quantity: "30 m³", received: "30 m³", date: "2025-11-20", deliveryStatus: "Livré", qualityStatus: "Approuvé", cost: "21,000 DH" },
  ];

  const pendingDeliveries = [
    { id: "FRN001", material: "Ciment", ordered: "5,000 kg", status: "En attente" },
  ];

  const pendingInspections = [
    { id: "FRN002", material: "Gravier", received: "20 m³", status: "En attente" },
  ];

  // Section A: À produire
  const toProduce = [
    { orderId: "ORD004", product: "Hourdi", missing: "120", allocated: "Oui", status: "À produire" },
    { orderId: "ORD010", product: "Béton", missing: "8 m³", allocated: "Oui", status: "À produire" },
    { orderId: "ORD012", product: "Poutrelle", missing: "150 poutrelles", allocated: "Oui", status: "À produire" },
  ];

  // Section B: En production
  const inProduction = [
    { orderId: "ORD007", product: "Béton", quantity: "5 m³", inProduction: "30 m³", status: "En cours" },
    { orderId: "ORD011", product: "Poutrelle", quantity: "200 poutrelles", inProduction: "600 poutrelles", status: "En cours" },
    { orderId: "ORD013", product: "Brique", quantity: "500 pièces", inProduction: "1,200 pièces", status: "En cours" },
  ];

  // Section C: Production terminée (historique récent)
  const completedProduction = [
    { orderId: "ORD001", product: "Hourdi", planned: "200 pièces", waste: "5 pièces", net: "195 pièces", validationDate: "2025-11-28" },
    { orderId: "ORD002", product: "Béton", planned: "10 m³", waste: "0.2 m³", net: "9.8 m³", validationDate: "2025-11-27" },
    { orderId: "ORD003", product: "Poutrelle", planned: "100 poutrelles", waste: "2 poutrelles", net: "98 poutrelles", validationDate: "2025-11-26" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Inventaire</h1>
          <p className="text-muted-foreground">
            Gestion des matières premières, produits finis, réceptions et production
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="raw-materials">Matières Premières</TabsTrigger>
            <TabsTrigger value="finished-goods">Produits Finis</TabsTrigger>
            <TabsTrigger value="supplier-orders">Commandes Fournisseurs</TabsTrigger>
            <TabsTrigger value="production">Production</TabsTrigger>
          </TabsList>

          <TabsContent value="raw-materials" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Stock Matières Premières</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Quantité disponible</TableHead>
                      <TableHead>Quantité allouée</TableHead>
                      <TableHead>Quantité restante</TableHead>
                      <TableHead>Seuil minimum</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawMaterials.map((material, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{material.name}</TableCell>
                        <TableCell>{material.available}</TableCell>
                        <TableCell>{material.allocated}</TableCell>
                        <TableCell>{material.remaining}</TableCell>
                        <TableCell>{material.threshold}</TableCell>
                        <TableCell>
                          <Badge variant={material.status === "Stock bon" ? "default" : "destructive"}>
                            {material.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finished-goods" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Stock Produits Finis</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité disponible</TableHead>
                      <TableHead>Quantité allouée</TableHead>
                      <TableHead>Quantité restante</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {finishedGoods.map((product, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{product.product}</TableCell>
                        <TableCell>{product.available}</TableCell>
                        <TableCell>{product.allocated}</TableCell>
                        <TableCell>{product.remaining}</TableCell>
                        <TableCell>
                          <Badge variant={product.status === "Stock bon" ? "default" : "destructive"}>
                            {product.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="supplier-orders" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Commandes Fournisseurs (Matières Premières)</CardTitle>
                <CardDescription>Gérer les commandes aux fournisseurs</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input placeholder="Rechercher des commandes fournisseurs…" className="pl-10" />
                  </div>
                  <Button variant="outline">Exporter</Button>
                  <Button className="gap-2">
                    <Plus className="h-4 w-4" />
                    Nouvelle commande MP
                  </Button>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Fournisseur</TableHead>
                      <TableHead>Matière Première</TableHead>
                      <TableHead>Quantité</TableHead>
                      <TableHead>Quantité reçue nette</TableHead>
                      <TableHead>Date prévue</TableHead>
                      <TableHead>Statut livraison</TableHead>
                      <TableHead>Statut qualité</TableHead>
                      <TableHead>Coût total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {supplierOrders.map((order, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{order.id}</TableCell>
                        <TableCell>{order.supplier}</TableCell>
                        <TableCell>{order.material}</TableCell>
                        <TableCell>{order.quantity}</TableCell>
                        <TableCell>{order.received}</TableCell>
                        <TableCell>{order.date}</TableCell>
                        <TableCell>
                          <Badge variant={order.deliveryStatus === "Livré" ? "default" : "secondary"}>
                            {order.deliveryStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={order.qualityStatus === "Approuvé" ? "default" : order.qualityStatus === "En attente" ? "secondary" : "outline"}>
                            {order.qualityStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{order.cost}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Livraisons en attente de confirmation</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Quantité commandée</TableHead>
                      <TableHead>Statut livraison</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingDeliveries.map((delivery, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{delivery.id}</TableCell>
                        <TableCell>{delivery.material}</TableCell>
                        <TableCell>{delivery.ordered}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{delivery.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">Confirmer livraison</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Livraisons en attente d'inspection qualité</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande</TableHead>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Quantité reçue</TableHead>
                      <TableHead>Statut qualité</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingInspections.map((inspection, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{inspection.id}</TableCell>
                        <TableCell>{inspection.material}</TableCell>
                        <TableCell>{inspection.received}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{inspection.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm">Inspecter</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="production" className="space-y-6">
            {/* Section A: À produire */}
            <Card>
              <CardHeader>
                <CardTitle>À produire</CardTitle>
                <CardDescription>Commandes où le stock produits finis est insuffisant mais les matières premières sont disponibles</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande client</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité manquante</TableHead>
                      <TableHead>Matières premières allouées</TableHead>
                      <TableHead>Statut production</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {toProduce.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{item.orderId}</TableCell>
                        <TableCell>{item.product}</TableCell>
                        <TableCell>{item.missing}</TableCell>
                        <TableCell>
                          <Badge variant={item.allocated === "Oui" ? "default" : "destructive"}>
                            {item.allocated}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{item.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm" onClick={() => {}}>
                            Lancer la production
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section B: En production */}
            <Card>
              <CardHeader>
                <CardTitle>En production</CardTitle>
                <CardDescription>Batches actuellement en cours de production</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande client</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité à produire</TableHead>
                      <TableHead>Quantité déjà en production</TableHead>
                      <TableHead>Statut production</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {inProduction.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{item.orderId}</TableCell>
                        <TableCell>{item.product}</TableCell>
                        <TableCell>{item.quantity}</TableCell>
                        <TableCell>{item.inProduction}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{item.status}</Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="outline" size="sm" onClick={() => {}}>
                            Terminer la production
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Section C: Production terminée */}
            <Card>
              <CardHeader>
                <CardTitle>Production terminée (historique récent)</CardTitle>
                <CardDescription>Dernières productions validées</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID Commande client</TableHead>
                      <TableHead>Produit</TableHead>
                      <TableHead>Quantité prévue</TableHead>
                      <TableHead>Casse</TableHead>
                      <TableHead>Quantité nette produite</TableHead>
                      <TableHead>Date validation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {completedProduction.map((item, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{item.orderId}</TableCell>
                        <TableCell>{item.product}</TableCell>
                        <TableCell>{item.planned}</TableCell>
                        <TableCell className="text-destructive">{item.waste}</TableCell>
                        <TableCell className="font-medium">{item.net}</TableCell>
                        <TableCell className="text-muted-foreground">{item.validationDate}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Inventory;
