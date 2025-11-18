import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const Billing = () => {
  const kpis = [
    { title: "Total facturé ce mois", value: "285,000 DH" },
    { title: "Total encaissé ce mois", value: "215,000 DH" },
    { title: "Factures en retard", value: "3" },
  ];

  const invoices = [
    { number: "FAC-2025-001", client: "Société Bâtiment A", invoiceDate: "2025-11-15", dueDate: "2025-12-15", amountHT: "45,000 DH", tva: "9,000 DH", amountTTC: "54,000 DH", paid: "54,000 DH", remaining: "0 DH", status: "Payée" },
    { number: "FAC-2025-002", client: "Entreprise Construction B", invoiceDate: "2025-11-18", dueDate: "2025-12-18", amountHT: "32,000 DH", tva: "6,400 DH", amountTTC: "38,400 DH", paid: "0 DH", remaining: "38,400 DH", status: "Envoyée" },
    { number: "FAC-2025-003", client: "Travaux Publics C", invoiceDate: "2025-11-20", dueDate: "2025-11-20", amountHT: "28,500 DH", tva: "5,700 DH", amountTTC: "34,200 DH", paid: "0 DH", remaining: "34,200 DH", status: "En retard" },
    { number: "FAC-2025-004", client: "Société Bâtiment A", invoiceDate: "2025-11-22", dueDate: "2025-12-22", amountHT: "52,000 DH", tva: "10,400 DH", amountTTC: "62,400 DH", paid: "30,000 DH", remaining: "32,400 DH", status: "Partiellement payée" },
    { number: "FAC-2025-005", client: "Projet Immobilier D", invoiceDate: "2025-11-25", dueDate: "2025-12-25", amountHT: "38,000 DH", tva: "7,600 DH", amountTTC: "45,600 DH", paid: "0 DH", remaining: "45,600 DH", status: "Brouillon" },
    { number: "FAC-2025-006", client: "Entreprise Construction B", invoiceDate: "2025-11-28", dueDate: "2025-12-28", amountHT: "41,500 DH", tva: "8,300 DH", amountTTC: "49,800 DH", paid: "49,800 DH", remaining: "0 DH", status: "Payée" },
    { number: "FAC-2025-007", client: "Travaux Publics C", invoiceDate: "2025-10-15", dueDate: "2025-11-15", amountHT: "25,000 DH", tva: "5,000 DH", amountTTC: "30,000 DH", paid: "0 DH", remaining: "30,000 DH", status: "Annulée" },
  ];

  const payments = [
    { reference: "PAY-001", date: "2025-11-16", client: "Société Bâtiment A", method: "Virement", amount: "54,000 DH", invoice: "FAC-2025-001", cashStatus: "Enregistré en caisse" },
    { reference: "PAY-002", date: "2025-11-20", client: "Projet Immobilier D", method: "Chèque", amount: "45,600 DH", invoice: "FAC-2025-003", cashStatus: "À intégrer" },
    { reference: "PAY-003", date: "2025-11-29", client: "Entreprise Construction B", method: "Espèces", amount: "49,800 DH", invoice: "FAC-2025-006", cashStatus: "Enregistré en caisse" },
    { reference: "PAY-004", date: "2025-11-30", client: "Travaux Publics C", method: "Virement", amount: "34,200 DH", invoice: "FAC-2025-004", cashStatus: "Enregistré en caisse" },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Facturation</h1>
          <p className="text-muted-foreground">
            Gestion des factures clients et paiements
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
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
            <CardTitle>Factures Clients</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N° Facture</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Date facture</TableHead>
                  <TableHead>Date d'échéance</TableHead>
                  <TableHead>Montant HT</TableHead>
                  <TableHead>TVA</TableHead>
                  <TableHead>Montant TTC</TableHead>
                  <TableHead>Montant encaissé</TableHead>
                  <TableHead>Solde restant</TableHead>
                  <TableHead>Statut</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((invoice, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{invoice.number}</TableCell>
                    <TableCell>{invoice.client}</TableCell>
                    <TableCell>{invoice.invoiceDate}</TableCell>
                    <TableCell>{invoice.dueDate}</TableCell>
                    <TableCell>{invoice.amountHT}</TableCell>
                    <TableCell>{invoice.tva}</TableCell>
                    <TableCell className="font-medium">{invoice.amountTTC}</TableCell>
                    <TableCell>{invoice.paid}</TableCell>
                    <TableCell>{invoice.remaining}</TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          invoice.status === "Payée" ? "default" : 
                          invoice.status === "En retard" ? "destructive" :
                          invoice.status === "Brouillon" ? "outline" :
                          invoice.status === "Partiellement payée" ? "secondary" :
                          invoice.status === "Annulée" ? "outline" :
                          "secondary"
                        }
                        className={
                          invoice.status === "Partiellement payée" ? "bg-amber-500 text-white" : ""
                        }
                      >
                        {invoice.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Paiements Reçus</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Référence paiement</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Mode de paiement</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Facture liée</TableHead>
                  <TableHead>Statut intégration caisse</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{payment.reference}</TableCell>
                    <TableCell>{payment.date}</TableCell>
                    <TableCell>{payment.client}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{payment.method}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{payment.amount}</TableCell>
                    <TableCell>{payment.invoice}</TableCell>
                    <TableCell>
                      <Badge variant={payment.cashStatus === "Enregistré en caisse" ? "default" : "secondary"}>
                        {payment.cashStatus}
                      </Badge>
                    </TableCell>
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

export default Billing;
