import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

const Cashier = () => {
  const summary = [
    { title: "Solde caisse du jour", value: "125,000 DH" },
    { title: "Entrées du jour", value: "185,000 DH" },
    { title: "Sorties du jour", value: "60,000 DH" },
  ];

  const transactions = [
    { reference: "CASH-001", date: "2025-11-30 09:15", type: "Entrée", source: "Facturation client", description: "Paiement client - FAC-2025-001", amount: "54,000 DH", method: "Virement", link: "FAC-2025-001", document: "Reçu #001" },
    { reference: "CASH-002", date: "2025-11-30 10:30", type: "Sortie", source: "Fournisseur MP", description: "Achat matières premières - FRN001", amount: "25,000 DH", method: "Chèque", link: "FRN001", document: "Facture FRN001" },
    { reference: "CASH-003", date: "2025-11-30 11:45", type: "Entrée", source: "Facturation client", description: "Paiement client - FAC-2025-006", amount: "49,800 DH", method: "Espèces", link: "FAC-2025-006", document: "Reçu #002" },
    { reference: "CASH-004", date: "2025-11-30 13:20", type: "Sortie", source: "Salaire", description: "Salaires ouvriers", amount: "15,000 DH", method: "Espèces", link: "-", document: "Bordereau paie" },
    { reference: "CASH-005", date: "2025-11-30 14:10", type: "Entrée", source: "Facturation client", description: "Acompte client - ORD008", amount: "30,000 DH", method: "Virement", link: "ORD008", document: "Reçu #003" },
    { reference: "CASH-006", date: "2025-11-30 15:00", type: "Sortie", source: "Autre", description: "Carburant véhicules", amount: "3,500 DH", method: "Espèces", link: "-", document: "Facture carburant" },
    { reference: "CASH-007", date: "2025-11-30 15:45", type: "Entrée", source: "Facturation client", description: "Paiement client - FAC-2025-004", amount: "34,200 DH", method: "Chèque", link: "FAC-2025-004", document: "Reçu #004" },
    { reference: "CASH-008", date: "2025-11-30 16:30", type: "Sortie", source: "Autre", description: "Maintenance équipement", amount: "8,500 DH", method: "Virement", link: "-", document: "Facture maintenance" },
    { reference: "CASH-009", date: "2025-11-30 17:00", type: "Entrée", source: "Facturation client", description: "Paiement client - FAC-2025-002", amount: "38,400 DH", method: "Virement", link: "FAC-2025-002", document: "Reçu #005" },
    { reference: "CASH-010", date: "2025-11-30 17:30", type: "Sortie", source: "Autre", description: "Fournitures bureau", amount: "1,200 DH", method: "Espèces", link: "-", document: "Facture fournitures" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Caisse</h1>
          <p className="text-muted-foreground">
            Journal de caisse et mouvements financiers
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {summary.map((item, idx) => (
            <Card key={idx}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{item.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Journal de caisse</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Montant (DH)</TableHead>
                  <TableHead>Mode de paiement</TableHead>
                  <TableHead>Lien</TableHead>
                  <TableHead>Justificatif</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{transaction.reference}</TableCell>
                    <TableCell>{transaction.date}</TableCell>
                    <TableCell>
                      <Badge variant={transaction.type === "Entrée" ? "default" : "destructive"}>
                        {transaction.type}
                      </Badge>
                    </TableCell>
                    <TableCell>{transaction.source}</TableCell>
                    <TableCell>{transaction.description}</TableCell>
                    <TableCell className="font-medium">{transaction.amount}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{transaction.method}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{transaction.link}</TableCell>
                    <TableCell className="text-muted-foreground">{transaction.document}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ajouter un mouvement</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select>
                  <SelectTrigger id="type">
                    <SelectValue placeholder="Sélectionner un type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="entree">Entrée</SelectItem>
                    <SelectItem value="sortie">Sortie</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="montant">Montant (DH)</Label>
                <Input id="montant" type="number" placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mode-paiement">Mode de paiement</Label>
                <Select>
                  <SelectTrigger id="mode-paiement">
                    <SelectValue placeholder="Sélectionner un mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="especes">Espèces</SelectItem>
                    <SelectItem value="cheque">Chèque</SelectItem>
                    <SelectItem value="virement">Virement</SelectItem>
                    <SelectItem value="carte">Carte</SelectItem>
                    <SelectItem value="autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <Select>
                  <SelectTrigger id="source">
                    <SelectValue placeholder="Sélectionner une source" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="facturation-client">Facturation client</SelectItem>
                    <SelectItem value="fournisseur-mp">Fournisseur MP</SelectItem>
                    <SelectItem value="salaire">Salaire</SelectItem>
                    <SelectItem value="autre">Autre</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lien">Lien</Label>
                <Input id="lien" placeholder="FAC-2025-007 ou FRN001" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" placeholder="Description du mouvement" />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="justificatif">Justificatif</Label>
                <Input id="justificatif" placeholder="Référence du justificatif (ex: Reçu #004)" />
              </div>
              <div className="md:col-span-2">
                <Button onClick={() => {}}>Enregistrer le mouvement</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Cashier;
