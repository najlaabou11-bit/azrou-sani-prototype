import React, { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { loadCEOData } from "@/lib/ceoAnalytics";
import { startOfMonth, endOfMonth } from "date-fns";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import RevenueChart from "@/components/charts/RevenueChart";
import CashflowChart from "@/components/charts/CashflowChart";

export default function CeoDashboard() {
  const [dateStart, setDateStart] = useState(startOfMonth(new Date()).toISOString());
  const [dateEnd, setDateEnd] = useState(endOfMonth(new Date()).toISOString());
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    loadCEOData(dateStart, dateEnd)
      .then((result) => {
        setData(result);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error loading CEO data:", error);
        setLoading(false);
      });
  }, [dateStart, dateEnd]);

  if (loading || !data) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="ml-2">Chargement…</span>
        </div>
      </DashboardLayout>
    );
  }

  //
  // === COMPUTATIONS FOR KPIs ===
  //

  const totalOrders = data.clientOrders.length;
  const requiringProduction = data.clientOrders.filter(
    (o: any) => o.production_status === "Production requise"
  ).length;
  const completedOrders = data.clientOrders.filter(
    (o: any) => o.delivery_status === "Livrée"
  ).length;

  const productionYield = (() => {
    let total = 0;
    let net = 0;
    let scrap = 0;

    data.productionBatches.forEach((b: any) => {
      total += Number(b.planned_qty || 0);
      net += Number(b.net_produced || 0);
      scrap += Number(b.casse || 0);
    });

    return {
      yield: total > 0 ? (net / total) * 100 : 0,
      scrapRate: total > 0 ? (scrap / total) * 100 : 0,
    };
  })();

  const overdueInvoices = data.clientInvoices.filter(
    (inv: any) => inv.remaining > 0 && inv.due_date && new Date(inv.due_date) < new Date()
  );
  const overdueAmount = overdueInvoices.reduce(
    (sum: number, inv: any) => sum + Number(inv.remaining || 0),
    0
  );

  const revenue = data.clientInvoices.reduce(
    (t: number, inv: any) => t + Number(inv.montant_brut || 0),
    0
  );
  const avgBasket = data.clientInvoices.length > 0 ? revenue / data.clientInvoices.length : 0;

  const paymentsIn = data.payments.filter((p: any) => p.source_type === "client");
  const paymentsOut = data.payments.filter((p: any) => p.source_type === "supplier");

  const cashIn = paymentsIn.reduce((t: number, p: any) => t + Number(p.amount || 0), 0);
  const cashOut = paymentsOut.reduce((t: number, p: any) => t + Number(p.amount || 0), 0);

  const receivables = data.clientInvoices.reduce(
    (t: number, inv: any) => t + Number(inv.remaining || 0),
    0
  );
  const payables = data.supplierInvoices.reduce(
    (t: number, inv: any) => t + Number(inv.remaining || 0),
    0
  );

  const topClients = (() => {
    const map = new Map();

    data.clientInvoices.forEach((inv: any) => {
      const name = inv.name || "Inconnu";
      const prev = map.get(name) || {
        name,
        totalRevenue: 0,
        invoiceCount: 0,
        lastInvoice: null,
        lastInvoiceDate: null,
      };

      prev.totalRevenue += Number(inv.montant_brut || 0);
      prev.invoiceCount += 1;

      // pick the latest invoice
      const dateStr = inv.validated_at || inv.created_at;
      if (dateStr) {
        const date = new Date(dateStr);
        if (!prev.lastInvoiceDate || date > prev.lastInvoiceDate) {
          prev.lastInvoice = inv.invoice_number || "—";
          prev.lastInvoiceDate = date;
        }
      }

      map.set(name, prev);
    });

    return [...map.values()]
      .sort((a, b) => b.totalRevenue - a.totalRevenue)
      .slice(0, 5);
  })();

  const topSuppliers = (() => {
    const map = new Map();

    data.supplierInvoices.forEach((inv: any) => {
      const name = inv.name || "Inconnu";
      const prev = map.get(name) || {
        name,
        totalPurchases: 0,
        invoiceCount: 0,
        lastInvoice: null,
        lastInvoiceDate: null,
      };

      prev.totalPurchases += Number(inv.montant_brut || 0);
      prev.invoiceCount += 1;

      const dateStr = inv.validated_at || inv.created_at;
      if (dateStr) {
        const date = new Date(dateStr);
        if (!prev.lastInvoiceDate || date > prev.lastInvoiceDate) {
          prev.lastInvoice = inv.invoice_number || "—";
          prev.lastInvoiceDate = date;
        }
      }

      map.set(name, prev);
    });

    return [...map.values()]
      .sort((a, b) => b.totalPurchases - a.totalPurchases)
      .slice(0, 5);
  })();

  //
  // CEO PAGE UI
  //
  return (
    <DashboardLayout>
      <div className="space-y-8 p-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Direction</h1>
          <p className="text-gray-600">
            Vue d'ensemble des performances et indicateurs clés
          </p>
        </div>

        {/* ================= KPIs TOP ================= */}
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Commandes clients
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">{totalOrders}</CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                % nécessitant production
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {totalOrders > 0 ? ((requiringProduction / totalOrders) * 100).toFixed(1) + "%" : "0%"}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                % commandes complétées
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {totalOrders > 0 ? ((completedOrders / totalOrders) * 100).toFixed(1) + "%" : "0%"}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Commandes matières premières
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">{data.supplierOrders.length}</CardContent>
          </Card>
        </div>

        {/* ================= PRODUCTION & INVENTORY KPIs ================= */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rendement production
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {productionYield.yield.toFixed(1)} %
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Taux de casse
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {productionYield.scrapRate.toFixed(1)} %
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Articles en alerte stock
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {data.stockRM.filter((i: any) => Number(i.available_qty || 0) < Number(i.min_threshold || 0)).length +
               data.stockFG.filter((i: any) => Number(i.available_qty || 0) <= 0).length}
            </CardContent>
          </Card>
        </div>

        {/* ================= BILLING KPIs ================= */}
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">CA TTC</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {revenue.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Panier moyen</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">{avgBasket.toFixed(0)} DH</CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Factures en retard
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-red-600">
              {overdueAmount.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>
        </div>

        {/* ================= CASH KPIs ================= */}
        <div className="grid grid-cols-4 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Encaissements</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {cashIn.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Décaissements</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold">
              {cashOut.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">Créances clients</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-red-600">
              {receivables.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dettes fournisseurs
              </CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-bold text-red-600">
              {payables.toLocaleString("fr-FR")} DH
            </CardContent>
          </Card>
        </div>

        {/* ================= CHARTS ================= */}
        <div className="grid grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Revenus Mensuels</CardTitle>
            </CardHeader>
            <CardContent>
              <RevenueChart invoices={data.clientInvoices} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cash Flow</CardTitle>
            </CardHeader>
            <CardContent>
              <CashflowChart payments={data.payments} />
            </CardContent>
          </Card>
        </div>

        {/* ================= TOP CLIENTS & SUPPLIERS ================= */}
        <div className="space-y-6 mt-10">
          <Card>
            <CardHeader>
              <CardTitle>Top Clients</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2">Client</th>
                    <th className="py-2">Chiffre d'affaires</th>
                    <th className="py-2">Nombre de factures</th>
                    <th className="py-2">Dernière facture</th>
                  </tr>
                </thead>
                <tbody>
                  {topClients.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-muted-foreground">
                        Aucun client
                      </td>
                    </tr>
                  ) : (
                    topClients.map((c: any) => (
                      <tr key={c.name} className="border-b">
                        <td className="py-2">{c.name}</td>
                        <td className="py-2">{c.totalRevenue.toLocaleString("fr-FR")} DH</td>
                        <td className="py-2">{c.invoiceCount}</td>
                        <td className="py-2">{c.lastInvoice}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>

          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Top Fournisseurs</CardTitle>
            </CardHeader>
            <CardContent>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2">Fournisseur</th>
                    <th className="py-2">Montant total</th>
                    <th className="py-2">Nombre de factures</th>
                    <th className="py-2">Dernière facture</th>
                  </tr>
                </thead>
                <tbody>
                  {topSuppliers.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-4 text-center text-muted-foreground">
                        Aucun fournisseur
                      </td>
                    </tr>
                  ) : (
                    topSuppliers.map((s: any) => (
                      <tr key={s.name} className="border-b">
                        <td className="py-2">{s.name}</td>
                        <td className="py-2">{s.totalPurchases.toLocaleString("fr-FR")} DH</td>
                        <td className="py-2">{s.invoiceCount}</td>
                        <td className="py-2">{s.lastInvoice}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
