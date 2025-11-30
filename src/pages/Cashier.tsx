import React, { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { supabase } from "@/lib/supabase";
import {
  Card, CardContent, CardHeader, CardTitle
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function CashierPage() {
  const [clientAccounts, setClientAccounts] = useState<any[]>([]);
  const [supplierAccounts, setSupplierAccounts] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(true);

  const [search, setSearch] = useState("");
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentNotes, setPaymentNotes] = useState("");

  async function loadClientAccounts() {
    const { data, error } = await supabase
      .from("cashier_accounts")
      .select("*")
      .eq("source_type", "client")
      .order("updated_at", { ascending: false });

    if (!error) setClientAccounts(data || []);
  }

  async function loadSupplierAccounts() {
    const { data, error } = await supabase
      .from("cashier_accounts")
      .select("*")
      .eq("source_type", "supplier")
      .order("updated_at", { ascending: false });

    if (!error) setSupplierAccounts(data || []);
  }

  async function loadPayments() {
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .order("paid_at", { ascending: false });

    if (!error) setPayments(data || []);
    setLoadingPayments(false);
  }

  useEffect(() => {
    setLoading(true);
    Promise.all([loadClientAccounts(), loadSupplierAccounts(), loadPayments()])
      .finally(() => setLoading(false));
  }, []);

  const filterAccounts = (accounts: any[]) => {
    if (!search) return accounts;
    const q = search.toLowerCase();
    return accounts.filter((a) =>
      (a.name || "").toLowerCase().includes(q) ||
      (a.invoice_id || "").toLowerCase().includes(q) ||
      (a.source_id || "").toLowerCase().includes(q)
    );
  };

  const openPaymentModal = (account: any) => {
    if (account.remaining <= 0) return;
    setSelectedAccount(account);
    setPaymentAmount("");
    setPaymentMethod("cash");
    setPaymentNotes("");
    setPaymentModalOpen(true);
  };

  const submitPayment = async () => {
    if (!selectedAccount) return;

    if (selectedAccount.remaining <= 0) {
      toast.error("Cette facture est déjà réglée.");
      return;
    }

    const amount = Number(paymentAmount);
    if (!amount || amount <= 0) {
      toast.error("Montant invalide");
      return;
    }

    try {
      const { error } = await supabase.from("payments").insert([{
        invoice_id: selectedAccount.invoice_id,
        source_type: selectedAccount.source_type,
        source_id: selectedAccount.source_id,
        name: selectedAccount.name,
        amount,
        method: paymentMethod,
        notes: paymentNotes,
        paid_at: new Date().toISOString()
      }]);

      if (error) throw error;

      await loadClientAccounts();
      await loadSupplierAccounts();
      await loadPayments();

      setPaymentModalOpen(false);
      toast.success("Paiement ajouté");
    } catch (err) {
      console.error("submitPayment:", err);
      toast.error(err instanceof Error ? err.message : "Erreur lors du paiement");
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="ml-2">Chargement du caissier...</span>
        </div>
      </DashboardLayout>
    );
  }

  const clients = filterAccounts(clientAccounts);
  const suppliers = filterAccounts(supplierAccounts);

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Caisse</h1>
            <p className="text-gray-600">Gérer les paiements clients et fournisseurs</p>
          </div>

          <Input
            placeholder="Rechercher client / facture / commande..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72"
          />
        </div>

        {/* Client accounts */}
        <Card>
          <CardHeader>
            <CardTitle>Clients — Factures à encaisser</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Facture</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payé</TableHead>
                  <TableHead>Reste</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead>Statut Paiement</TableHead>
                  <TableHead>Statut Échéance</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {clients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-6">
                      Aucune facture client
                    </TableCell>
                  </TableRow>
                ) : (
                  clients.map((a) => {
                    const today = new Date();
                    const due = a.due_date ? new Date(a.due_date) : null;
                    
                    let deadlineStatus = "—";
                    
                    if (a.remaining <= 0) {
                      deadlineStatus = "À temps";
                    } else if (due && today > due) {
                      deadlineStatus = "En retard";
                    } else if (due) {
                      deadlineStatus = "En cours";
                    }
                    
                    return (
                    <TableRow key={a.invoice_id}>
                      <TableCell className="font-medium">{a.invoice_id}</TableCell>
                      <TableCell>{a.name}</TableCell>
                      <TableCell>{Number(a.total_amount * 1.20).toLocaleString()} DH</TableCell>
                      <TableCell>{Number(a.total_paid).toLocaleString()} DH</TableCell>
                      <TableCell>{Number((a.total_amount * 1.20) - a.total_paid).toLocaleString()} DH</TableCell>
                      <TableCell>
                        {a.due_date
                          ? new Date(a.due_date).toLocaleDateString("fr-FR")
                          : "—"}
                      </TableCell>
                      {/* Payment status */}
                      <TableCell>
                        {a.status === "paid" && (
                          <span className="text-green-600 font-medium">Payé</span>
                        )}
                        {a.status === "partial" && (
                          <span className="text-yellow-600 font-medium">Partiel</span>
                        )}
                        {a.status === "unpaid" && (
                          <span className="text-red-600 font-medium">Impayé</span>
                        )}
                      </TableCell>
                      {/* On-time / late status */}
                      <TableCell>
                        {deadlineStatus === "À temps" && (
                          <span className="text-green-600">À temps</span>
                        )}
                        {deadlineStatus === "En retard" && (
                          <span className="text-red-600 font-bold">En retard</span>
                        )}
                        {deadlineStatus === "En cours" && (
                          <span className="text-yellow-600">En cours</span>
                        )}
                        {deadlineStatus === "—" && <span>—</span>}
                      </TableCell>
                      <TableCell>
                        {a.remaining <= 0 ? (
                          <Badge variant="secondary" className="bg-gray-200 text-gray-700">
                            Payé
                          </Badge>
                        ) : (
                          <Button onClick={() => openPaymentModal(a)}>Ajouter paiement</Button>
                        )}
                      </TableCell>
                    </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Supplier accounts */}
        <Card>
          <CardHeader>
            <CardTitle>Fournisseurs — Paiements à effectuer</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Facture</TableHead>
                  <TableHead>Fournisseur</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payé</TableHead>
                  <TableHead>Reste</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead>Statut Paiement</TableHead>
                  <TableHead>Statut Échéance</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {suppliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-6">
                      Aucune facture fournisseur
                    </TableCell>
                  </TableRow>
                ) : (
                  suppliers.map((a) => {
                    const today = new Date();
                    const due = a.due_date ? new Date(a.due_date) : null;
                    
                    let deadlineStatus = "—";
                    
                    if (a.remaining <= 0) {
                      deadlineStatus = "À temps";
                    } else if (due && today > due) {
                      deadlineStatus = "En retard";
                    } else if (due) {
                      deadlineStatus = "En cours";
                    }
                    
                    return (
                    <TableRow key={a.invoice_id}>
                      <TableCell className="font-medium">{a.invoice_id}</TableCell>
                      <TableCell>{a.name}</TableCell>
                      <TableCell>{Number(a.total_amount).toLocaleString()} DH</TableCell>
                      <TableCell>{Number(a.total_paid).toLocaleString()} DH</TableCell>
                      <TableCell>{Number(a.remaining).toLocaleString()} DH</TableCell>
                      <TableCell>
                        {a.due_date
                          ? new Date(a.due_date).toLocaleDateString("fr-FR")
                          : "—"}
                      </TableCell>
                      {/* Payment status */}
                      <TableCell>
                        {a.status === "paid" && (
                          <span className="text-green-600 font-medium">Payé</span>
                        )}
                        {a.status === "partial" && (
                          <span className="text-yellow-600 font-medium">Partiel</span>
                        )}
                        {a.status === "unpaid" && (
                          <span className="text-red-600 font-medium">Impayé</span>
                        )}
                      </TableCell>
                      {/* On-time / late status */}
                      <TableCell>
                        {deadlineStatus === "À temps" && (
                          <span className="text-green-600">À temps</span>
                        )}
                        {deadlineStatus === "En retard" && (
                          <span className="text-red-600 font-bold">En retard</span>
                        )}
                        {deadlineStatus === "En cours" && (
                          <span className="text-yellow-600">En cours</span>
                        )}
                        {deadlineStatus === "—" && <span>—</span>}
                      </TableCell>
                      <TableCell>
                        {a.remaining <= 0 ? (
                          <Badge variant="secondary" className="bg-gray-200 text-gray-700">
                            Payé
                          </Badge>
                        ) : (
                          <Button onClick={() => openPaymentModal(a)}>Ajouter paiement</Button>
                        )}
                      </TableCell>
                    </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Payment history */}
        <Card>
          <CardHeader>
            <CardTitle>Historique des paiements</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID Paiement</TableHead>
                  <TableHead>Facture</TableHead>
                  <TableHead>Nom</TableHead>
                  <TableHead>Montant</TableHead>
                  <TableHead>Méthode</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Reçu</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {loadingPayments ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Chargement...
                    </TableCell>
                  </TableRow>
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Aucun paiement
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.id}</TableCell>
                      <TableCell>{p.invoice_id}</TableCell>
                      <TableCell>{p.name}</TableCell>
                      <TableCell>{Number(p.amount).toLocaleString()} DH</TableCell>
                      <TableCell>{p.method}</TableCell>
                      <TableCell>{p.paid_at ? new Date(p.paid_at).toLocaleString() : "—"}</TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          onClick={async () => {
                            // If receipt exists → download
                            if (p.receipt_url) {
                              window.open(p.receipt_url, "_blank");
                              return;
                            }

                            // Else → generate receipt
                            const account = [...clientAccounts, ...supplierAccounts]
                              .find(acc => acc.invoice_id === p.invoice_id);

                            if (!account) {
                              toast.error("Impossible de charger les données de facture.");
                              return;
                            }

                            const { generatePaymentReceipt } = await import("@/services/paymentReceiptService");

                            const url = await generatePaymentReceipt(p, account);

                            if (!url) {
                              toast.error("Erreur lors de la génération du reçu.");
                              return;
                            }

                            // Save URL in DB
                            await supabase
                              .from("payments")
                              .update({ receipt_url: url })
                              .eq("id", p.id);

                            await loadPayments();
                            window.open(url, "_blank");
                          }}
                        >
                          Reçu PDF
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

      {/* Payment modal */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajouter paiement</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label>Facture</Label>
              <div className="font-medium">{selectedAccount?.invoice_id ?? "—"}</div>
              <div className="text-sm text-muted-foreground">{selectedAccount?.name ?? ""}</div>
            </div>

            <div>
              <Label>Montant</Label>
              <Input type="number" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} />
            </div>

            <div>
              <Label>Méthode</Label>
              <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Espèces</SelectItem>
                  <SelectItem value="bank">Virement</SelectItem>
                  <SelectItem value="check">Chèque</SelectItem>
                  <SelectItem value="mobile">Mobile</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Notes</Label>
              <Input value={paymentNotes} onChange={(e) => setPaymentNotes(e.target.value)} />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPaymentModalOpen(false)}>Annuler</Button>
              <Button onClick={submitPayment}>Valider paiement</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
