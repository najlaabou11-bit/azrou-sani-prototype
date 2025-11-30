import React, { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { supabase } from "@/lib/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { supplierOrderStore } from "@/state/supplierOrderStore";

export default function BillingPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [supplierReady, setSupplierReady] = useState([]);
  const [loadingSupplier, setLoadingSupplier] = useState(true);
  // ---------- invoices state ----------
  const [invoices, setInvoices] = useState([]);
  const [loadingInvoices, setLoadingInvoices] = useState(true);

  async function load() {
    const { data, error } = await supabase
      .from("billing_ready_client")
      .select("*")
      .eq("validated", false)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Billing fetch error:", error);
      setRows([]);
    } else {
      setRows(data || []);
    }
    setLoading(false);
  }

  async function loadSupplier() {
    const { data, error } = await supabase
      .from("billing_ready_supplier")
      .select("*")
      .eq("validated", false)
      .order("created_at", { ascending: false });

    if (!error) setSupplierReady(data || []);
    setLoadingSupplier(false);
  }

  async function loadInvoices() {
    const { data, error } = await supabase
      .from("invoices")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to load invoices:", error);
      setInvoices([]);
    } else {
      setInvoices(data || []);
    }
    setLoadingInvoices(false);
  }

  useEffect(() => {
    load();
    loadSupplier();
    loadInvoices();
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-6">Chargement…</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Facturation</h1>
            <p className="text-gray-600">Gérer les factures clients et fournisseurs</p>
          </div>
          <Button
            variant="outline"
            onClick={async () => {
              const res = await supplierOrderStore.backfillBillingEntries();
              // show simple toast or console log
              console.log("Backfill result:", res);
              await loadSupplier(); // reload supplier billing list
            }}
          >
            Backfill supplier billing
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Commandes Clients Prêtes</CardTitle>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Livré le</TableHead>
                  <TableHead>Montant brut</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-6">
                      Aucune commande client prête
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.order_id}</TableCell>
                      <TableCell>{r.client_name}</TableCell>
                      <TableCell>{r.delivered_at ? new Date(r.delivered_at).toLocaleString() : "-"}</TableCell>
                      <TableCell>{r.montant_brut}</TableCell>
                      <TableCell>{r.notes}</TableCell>

                      <TableCell>
                        <Button
                          onClick={async () => {
                            // create invoice row in invoices table
                            const { error: insertErr } = await supabase
                              .from("invoices")
                              .insert({
                                invoice_number: `INV-${Date.now()}`,
                                source_type: "client",
                                source_id: r.order_id,
                                name: r.client_name,
                                montant_brut: r.montant_brut,
                                notes: r.notes || null,
                                validated_at: new Date().toISOString(),
                                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                              });

                            if (insertErr) {
                              console.error("Failed to create invoice:", insertErr);
                              return;
                            }

                            // mark original billing_ready_client row validated
                            const { error: updErr } = await supabase
                              .from("billing_ready_client")
                              .update({ validated: true })
                              .eq("id", r.id);

                            if (updErr) {
                              console.error("Failed to mark billing_ready_client validated:", updErr);
                            }

                            // refresh UI lists
                            await load();
                            await loadInvoices();
                          }}
                        >
                          Valider
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Commandes Fournisseurs Prêtes</CardTitle>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Reçu le</TableHead>
                  <TableHead>Montant brut</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loadingSupplier ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Chargement...
                    </TableCell>
                  </TableRow>
                ) : supplierReady.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Aucune commande fournisseur prête
                    </TableCell>
                  </TableRow>
                ) : (
                  supplierReady.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>{row.supplier_order_id}</TableCell>
                      <TableCell>{row.supplier_name}</TableCell>
                      <TableCell>
                        {row.received_at ? new Date(row.received_at).toLocaleString() : "—"}
                      </TableCell>
                      <TableCell>{row.montant_brut?.toLocaleString()} DH</TableCell>
                      <TableCell>{row.notes || "—"}</TableCell>
                      <TableCell>
                        <Button
                          className="bg-blue-600 text-white"
                          onClick={async () => {
                            // create invoice record
                            const { error: insertErr } = await supabase
                              .from("invoices")
                              .insert({
                                invoice_number: `INV-${Date.now()}`,
                                source_type: "supplier",
                                source_id: row.supplier_order_id,
                                name: row.supplier_name,
                                montant_brut: row.montant_brut,
                                notes: row.notes || null,
                                validated_at: new Date().toISOString(),
                                due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                              });

                            if (insertErr) {
                              console.error("Failed to create invoice:", insertErr);
                              return;
                            }

                            // mark billing_ready_supplier row validated
                            const { error: updErr } = await supabase
                              .from("billing_ready_supplier")
                              .update({ validated: true })
                              .eq("id", row.id);

                            if (updErr) {
                              console.error("Failed to mark billing_ready_supplier validated:", updErr);
                            }

                            // refresh supplier and invoices lists
                            await loadSupplier();
                            await loadInvoices();
                          }}
                        >
                          Valider
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Factures</CardTitle>
          </CardHeader>

          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Numéro</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>PDF</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loadingInvoices ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Chargement...
                    </TableCell>
                  </TableRow>
                ) : invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      Aucune facture
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell>{inv.invoice_number}</TableCell>
                      <TableCell>{inv.source_type}</TableCell>
                      <TableCell>{inv.name}</TableCell>
                      <TableCell>{Number(inv.montant_brut).toLocaleString()} DH</TableCell>
                      <TableCell>{inv.validated_at ? new Date(inv.validated_at).toLocaleDateString("fr-FR") : "—"}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          onClick={async () => {
                            // get invoice row
                            const { data: invoice, error: invErr } = await supabase
                              .from("invoices")
                              .select("*")
                              .eq("id", inv.id)
                              .single();

                            if (invErr || !invoice) {
                              console.error("Invoice fetch failed", invErr);
                              return;
                            }

                            let details = null;

                            if (invoice.source_type === "supplier") {
                              const { data } = await supabase
                                .from("supplier_orders")
                                .select("quantity_ordered, unit_price")
                                .eq("id", invoice.source_id)
                                .single();

                              details = {
                                quantity: data?.quantity_ordered || 1,
                                unit_price: data?.unit_price || invoice.montant_brut,
                              };
                            }

                            if (invoice.source_type === "client") {
                              const { data } = await supabase
                                .from("client_orders")
                                .select("quantity, amount")
                                .eq("id", invoice.source_id)
                                .single();

                              details = {
                                quantity: data?.quantity || 1,
                                unit_price: data?.amount && data?.quantity ? data.amount / data.quantity : invoice.montant_brut,
                              };
                            }

                            const { generateInvoicePdf } = await import("@/utils/generateInvoicePdf");
                            const { downloadBlob } = await import("@/utils/downloadBlob");

                            const pdfBytes = await generateInvoicePdf(invoice, details);
                            downloadBlob(pdfBytes, `${invoice.invoice_number}.pdf`);
                          }}
                        >
                          Télécharger PDF
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
