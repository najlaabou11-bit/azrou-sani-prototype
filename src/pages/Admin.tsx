import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Eye, Plus, Pencil, Trash2 } from "lucide-react";
import { userStore } from "@/state/userStore";
import { productsStore } from "@/state/productsStore";
import { stockStore } from "@/state/stockStore";
import { materialsStore } from "@/state/materialsStore";
import { useStore } from "@/state/hooks";
import { Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

const Admin = () => {
  const userState = useStore(userStore);
  const productsState = useStore(productsStore);
  const stockState = useStore(stockStore);
  const materialsState = useStore(materialsStore);

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createUserModalOpen, setCreateUserModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states for create user
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    role: "Logistique" as string,
    active: true,
  });

  // Form states for edit user
  const [editingUser, setEditingUser] = useState({
    name: "",
    email: "",
    role: "Logistique" as string,
    active: true,
  });

  // System parameters editing states
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [editingVAT, setEditingVAT] = useState<any>(null);
  const [editingThreshold, setEditingThreshold] = useState<any>(null);
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<any>(null);

  // Payment methods state (will be loaded from DB or kept as local state)
  const [paymentMethods, setPaymentMethods] = useState<Array<{ id?: string; label: string }>>([
    { label: "Espèces" },
    { label: "Chèque" },
    { label: "Virement" },
    { label: "Carte" },
  ]);

  useEffect(() => {
    userStore.loadUsers();
    productsStore.loadProducts();
    stockStore.loadStockLevels();
    materialsStore.loadMaterials();
  }, []);

  const selectedUser = selectedUserId ? (userState.users || []).find((u) => u.id === selectedUserId) : null;

  const handleUserClick = (userId: string) => {
    setSelectedUserId(userId);
    const user = (userState.users || []).find((u) => u.id === userId);
    if (user) {
      setEditingUser({
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
      });
    }
    setDrawerOpen(true);
  };

  const handleCreateUser = () => {
    setNewUser({
      name: "",
      email: "",
      role: "Logistique",
      active: true,
    });
    setCreateUserModalOpen(true);
  };

  const saveNewUser = async () => {
    if (!newUser.name.trim() || !newUser.email.trim()) {
      toast.error("Le nom et l'email sont requis");
      return;
    }

    setSaving(true);
    try {
      // Insert into Supabase users table
      const { data, error } = await supabase
        .from("users")
        .insert({
          name: newUser.name.trim(),
          email: newUser.email.trim(),
          role: newUser.role,
          active: newUser.active,
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      toast.success("Utilisateur créé avec succès");
      await userStore.loadUsers();
      setCreateUserModalOpen(false);
      setNewUser({
        name: "",
        email: "",
        role: "Logistique",
        active: true,
      });
    } catch (err) {
      console.error("Error creating user:", err);
      toast.error(err instanceof Error ? err.message : "Erreur lors de la création");
    } finally {
      setSaving(false);
    }
  };

  const saveUserChanges = async () => {
    if (!selectedUserId || !selectedUser) return;

    if (!editingUser.name.trim() || !editingUser.email.trim()) {
      toast.error("Le nom et l'email sont requis");
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          name: editingUser.name.trim(),
          email: editingUser.email.trim(),
          role: editingUser.role,
          active: editingUser.active,
        })
        .eq("id", selectedUserId);

      if (error) {
        throw error;
      }

      toast.success("Modifications enregistrées.");
      await userStore.loadUsers();
      setDrawerOpen(false);
    } catch (err) {
      console.error("Error updating user:", err);
      toast.error(err instanceof Error ? err.message : "Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };

  const getModuleAccess = (role: string) => {
    const access: Record<string, string[]> = {
      "Logistique": ["Logistique"],
      "Inventaire": ["Inventaire"],
      "Facturation": ["Facturation"],
      "Caisse": ["Caisse"],
      "Direction": ["Direction"],
      "Admin": ["Logistique", "Inventaire", "Facturation", "Caisse", "Direction", "Admin"],
    };
    return access[role] || [];
  };

  // Get raw material thresholds from stock
  const rawMaterialThresholds = (stockState.stockLevels || [])
    .filter((s) => s.itemType === "raw")
    .map((stock) => {
      const material = (materialsState.materials || []).find((m) => m.id === stock.itemId);
      return {
        id: stock.itemId,
        material: material?.name || stock.itemId,
        threshold: stock.minThreshold || 0,
        unit: material?.unit || "",
      };
    });

  const vatSettings = [
    { id: "1", type: "Standard", rate: "20%" },
    { id: "2", type: "Réduit", rate: "10%" },
    { id: "3", type: "Zéro", rate: "0%" },
  ];

  const getProductUnit = (productId: string) => {
    const product = (productsState.products || []).find((p) => p.id === productId);
    if (product?.unit === "piece") return "par pièce";
    if (product?.unit === "m3") return "par m³";
    if (product?.unit === "poutrelle") return "par poutrelle";
    return product?.unit || "";
  };

  const finishedGoodsDisplay = (productsState.products || []).map((product) => ({
    id: product.id,
    product: product.name,
    unit: getProductUnit(product.id),
  }));

  // CRUD handlers for system parameters
  const handleAddProduct = () => {
    setEditingProduct({ id: null, product: "", unit: "" });
  };

  const handleEditProduct = (product: any) => {
    setEditingProduct(product);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce produit ?")) return;
    // Delete from finished_goods table
    const { error } = await supabase.from("finished_goods").delete().eq("id", productId);
    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Produit supprimé");
      productsStore.loadProducts();
    }
  };

  const handleAddVAT = () => {
    setEditingVAT({ id: null, type: "", rate: "" });
  };

  const handleEditVAT = (vat: any) => {
    setEditingVAT(vat);
  };

  const handleDeleteVAT = (vatId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce paramètre TVA ?")) return;
    toast.info("Suppression de paramètres TVA à implémenter selon votre structure de base de données");
  };

  const handleAddThreshold = () => {
    setEditingThreshold({ id: null, material: "", threshold: "", unit: "" });
  };

  const handleEditThreshold = (threshold: any) => {
    setEditingThreshold(threshold);
  };

  const handleDeleteThreshold = async (materialId: string) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce seuil ?")) return;
    // Update min_threshold to 0 or delete logic
    const { error } = await supabase
      .from("raw_materials")
      .update({ min_threshold: 0 })
      .eq("id", materialId);
    if (error) {
      toast.error("Erreur lors de la suppression");
    } else {
      toast.success("Seuil supprimé");
      materialsStore.loadMaterials();
      stockStore.loadStockLevels();
    }
  };

  const handleAddPaymentMethod = () => {
    setEditingPaymentMethod({ id: null, label: "" });
  };

  const handleEditPaymentMethod = (method: any) => {
    setEditingPaymentMethod(method);
  };

  const handleDeletePaymentMethod = (index: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer ce mode de paiement ?")) return;
    const newMethods = [...paymentMethods];
    newMethods.splice(index, 1);
    setPaymentMethods(newMethods);
    toast.success("Mode de paiement supprimé");
  };

  const saveProduct = async () => {
    if (!editingProduct) return;
    if (!editingProduct.product.trim()) {
      toast.error("Le nom du produit est requis");
      return;
    }

    try {
      if (editingProduct.id) {
        // Update
        const { error } = await supabase
          .from("finished_goods")
          .update({
            name: editingProduct.product.trim(),
            unit: editingProduct.unit.trim(),
          })
          .eq("id", editingProduct.id);
        if (error) throw error;
        toast.success("Produit modifié");
      } else {
        // Create
        const { error } = await supabase.from("finished_goods").insert({
          id: `FP${Date.now()}`,
          name: editingProduct.product.trim(),
          unit: editingProduct.unit.trim(),
          available_qty: 0,
          allocated_qty: 0,
        });
        if (error) throw error;
        toast.success("Produit créé");
      }
      productsStore.loadProducts();
      setEditingProduct(null);
    } catch (err) {
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  const saveVAT = () => {
    if (!editingVAT) return;
    toast.info("Sauvegarde des paramètres TVA à implémenter selon votre structure de base de données");
    setEditingVAT(null);
  };

  const saveThreshold = async () => {
    if (!editingThreshold) return;
    if (!editingThreshold.material || !editingThreshold.threshold) {
      toast.error("Tous les champs sont requis");
      return;
    }

    try {
      const thresholdValue = Number(editingThreshold.threshold);
      if (isNaN(thresholdValue) || thresholdValue < 0) {
        toast.error("Le seuil doit être un nombre positif");
        return;
      }

      const { error } = await supabase
        .from("raw_materials")
        .update({ min_threshold: thresholdValue })
        .eq("id", editingThreshold.id);

      if (error) throw error;
      toast.success("Seuil modifié");
      materialsStore.loadMaterials();
      stockStore.loadStockLevels();
      setEditingThreshold(null);
    } catch (err) {
      toast.error("Erreur lors de la sauvegarde");
    }
  };

  const savePaymentMethod = () => {
    if (!editingPaymentMethod) return;
    if (!editingPaymentMethod.label.trim()) {
      toast.error("Le libellé est requis");
      return;
    }

    if (editingPaymentMethod.id !== null) {
      // Edit
      const newMethods = [...paymentMethods];
      const index = newMethods.findIndex((m) => m.id === editingPaymentMethod.id);
      if (index !== -1) {
        newMethods[index] = { ...newMethods[index], label: editingPaymentMethod.label.trim() };
        setPaymentMethods(newMethods);
        toast.success("Mode de paiement modifié");
      }
    } else {
      // Add
      setPaymentMethods([...paymentMethods, { label: editingPaymentMethod.label.trim() }]);
      toast.success("Mode de paiement ajouté");
    }
    setEditingPaymentMethod(null);
  };

  if (userState.loading && userState.users.length === 0) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="ml-2">Chargement des utilisateurs...</span>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin</h1>
          <p className="text-gray-600">
            Gestion des utilisateurs et paramètres système
          </p>
        </div>

        {(userState.error || productsState.error || stockState.error) && (
          <Alert variant="destructive">
            <AlertDescription>
              {userState.error || productsState.error || stockState.error}
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Utilisateurs</CardTitle>
                <CardDescription>Liste des utilisateurs du système</CardDescription>
              </div>
              <Button onClick={handleCreateUser}>
                <Plus className="w-4 h-4 mr-2" />
                Créer utilisateur
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nom</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {userState.users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Aucun utilisateur
                    </TableCell>
                  </TableRow>
                ) : (
                  userState.users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.active ? "default" : "secondary"}>
                          {user.active ? "Actif" : "Inactif"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => handleUserClick(user.id)}>
                          <Eye className="w-4 h-4 mr-2" />
                          Voir détails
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
            <CardTitle>Paramètres système</CardTitle>
            <CardDescription>Configuration du système</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="p-8 space-y-8">
              {/* Produits finis */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Produits finis</h3>
                  <Button variant="outline" size="sm" onClick={handleAddProduct}>
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produit</TableHead>
                      <TableHead>Unité</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {finishedGoodsDisplay.map((good) => (
                      <TableRow key={good.id}>
                        <TableCell className="font-medium">{good.product}</TableCell>
                        <TableCell className="text-muted-foreground">{good.unit}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditProduct(good)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteProduct(good.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paramètres TVA */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Paramètres TVA</h3>
                  <Button variant="outline" size="sm" onClick={handleAddVAT}>
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Taux (%)</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vatSettings.map((vat) => (
                      <TableRow key={vat.id}>
                        <TableCell className="font-medium">{vat.type}</TableCell>
                        <TableCell>{vat.rate}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditVAT(vat)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteVAT(vat.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Seuils minimum matières premières */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Seuils minimum matières premières</h3>
                  <Button variant="outline" size="sm" onClick={handleAddThreshold}>
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Seuil minimum</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawMaterialThresholds.map((threshold) => (
                      <TableRow key={threshold.id}>
                        <TableCell className="font-medium">{threshold.material}</TableCell>
                        <TableCell>
                          {threshold.threshold.toLocaleString()} {threshold.unit}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditThreshold(threshold)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteThreshold(threshold.id)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Modes de paiement */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Modes de paiement</h3>
                  <Button variant="outline" size="sm" onClick={handleAddPaymentMethod}>
                    <Plus className="w-4 h-4 mr-2" />
                    Ajouter
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Libellé</TableHead>
                      <TableHead>Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentMethods.map((method, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{method.label}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditPaymentMethod(method)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeletePaymentMethod(idx)}
                            >
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Create User Modal */}
      <Dialog open={createUserModalOpen} onOpenChange={setCreateUserModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Créer un utilisateur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nom complet</Label>
              <Input
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                placeholder="Nom complet"
              />
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="email@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label>Rôle</Label>
              <Select value={newUser.role} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Logistique">Logistique</SelectItem>
                  <SelectItem value="Inventaire">Inventaire</SelectItem>
                  <SelectItem value="Facturation">Facturation</SelectItem>
                  <SelectItem value="Caisse">Caisse</SelectItem>
                  <SelectItem value="Direction">Direction</SelectItem>
                  <SelectItem value="Admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Statut du compte</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={newUser.active}
                  onCheckedChange={(checked) => setNewUser({ ...newUser, active: checked })}
                />
                <Label>{newUser.active ? "Actif" : "Inactif"}</Label>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateUserModalOpen(false)}>
              Annuler
            </Button>
            <Button onClick={saveNewUser} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Enregistrement...
                </>
              ) : (
                "Sauvegarder"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Detail Drawer */}
      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader>
            <DrawerTitle>Détails utilisateur</DrawerTitle>
            <DrawerDescription>
              Informations personnelles et accès de {selectedUser?.name}
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4 pb-4 overflow-y-auto">
            {selectedUser && (
              <div className="p-8 space-y-8">
                {/* Informations personnelles */}
                <Card>
                  <CardHeader>
                    <CardTitle>Informations personnelles</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Nom complet</Label>
                      <Input
                        value={editingUser.name}
                        onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>E-mail</Label>
                      <Input
                        type="email"
                        value={editingUser.email}
                        onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Rôle</Label>
                      <Select
                        value={editingUser.role}
                        onValueChange={(value) => setEditingUser({ ...editingUser, role: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Logistique">Logistique</SelectItem>
                          <SelectItem value="Inventaire">Inventaire</SelectItem>
                          <SelectItem value="Facturation">Facturation</SelectItem>
                          <SelectItem value="Caisse">Caisse</SelectItem>
                          <SelectItem value="Direction">Direction</SelectItem>
                          <SelectItem value="Admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Statut du compte</Label>
                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={editingUser.active}
                          onCheckedChange={(checked) => setEditingUser({ ...editingUser, active: checked })}
                        />
                        <Label>{editingUser.active ? "Actif" : "Inactif"}</Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Rôle & accès */}
                <Card>
                  <CardHeader>
                    <CardTitle>Rôle & accès</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Rôle actuel</Label>
                      <Select
                        value={editingUser.role}
                        onValueChange={(value) => setEditingUser({ ...editingUser, role: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Logistique">Logistique</SelectItem>
                          <SelectItem value="Inventaire">Inventaire</SelectItem>
                          <SelectItem value="Facturation">Facturation</SelectItem>
                          <SelectItem value="Caisse">Caisse</SelectItem>
                          <SelectItem value="Direction">Direction</SelectItem>
                          <SelectItem value="Admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Modules accessibles</Label>
                      <div className="space-y-2 mt-2">
                        {["Logistique", "Inventaire", "Facturation", "Caisse", "Direction", "Admin"].map((module) => {
                          const hasAccess = getModuleAccess(editingUser.role).includes(module);
                          return (
                            <div key={module} className="flex items-center space-x-2">
                              <Checkbox checked={hasAccess} disabled />
                              <Label className="font-normal">{module}</Label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Save Button */}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setDrawerOpen(false)}>
                    Annuler
                  </Button>
                  <Button onClick={saveUserChanges} disabled={saving}>
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Enregistrement...
                      </>
                    ) : (
                      "Sauvegarder"
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>

      {/* Product Edit Dialog */}
      {editingProduct && (
        <Dialog open={!!editingProduct} onOpenChange={() => setEditingProduct(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingProduct.id ? "Modifier le produit" : "Ajouter un produit"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Produit</Label>
                <Input
                  value={editingProduct.product}
                  onChange={(e) => setEditingProduct({ ...editingProduct, product: e.target.value })}
                  placeholder="Nom du produit"
                />
              </div>
              <div className="space-y-2">
                <Label>Unité</Label>
                <Input
                  value={editingProduct.unit}
                  onChange={(e) => setEditingProduct({ ...editingProduct, unit: e.target.value })}
                  placeholder="Ex: pièce, m³, poutrelle"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingProduct(null)}>
                Annuler
              </Button>
              <Button onClick={saveProduct}>Sauvegarder</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* VAT Edit Dialog */}
      {editingVAT && (
        <Dialog open={!!editingVAT} onOpenChange={() => setEditingVAT(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingVAT.id ? "Modifier le paramètre TVA" : "Ajouter un paramètre TVA"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Type</Label>
                <Input
                  value={editingVAT.type}
                  onChange={(e) => setEditingVAT({ ...editingVAT, type: e.target.value })}
                  placeholder="Ex: Standard, Réduit, Zéro"
                />
              </div>
              <div className="space-y-2">
                <Label>Taux (%)</Label>
                <Input
                  value={editingVAT.rate}
                  onChange={(e) => setEditingVAT({ ...editingVAT, rate: e.target.value })}
                  placeholder="Ex: 20%"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingVAT(null)}>
                Annuler
              </Button>
              <Button onClick={saveVAT}>Sauvegarder</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Threshold Edit Dialog */}
      {editingThreshold && (
        <Dialog open={!!editingThreshold} onOpenChange={() => setEditingThreshold(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingThreshold.id ? "Modifier le seuil minimum" : "Ajouter un seuil minimum"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Matière première</Label>
                <Select
                  value={editingThreshold.id || ""}
                  onValueChange={(value) => {
                    const material = (materialsState.materials || []).find((m) => m.id === value);
                    setEditingThreshold({
                      ...editingThreshold,
                      id: value,
                      material: material?.name || "",
                      unit: material?.unit || "",
                    });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une matière première" />
                  </SelectTrigger>
                  <SelectContent>
                    {(materialsState.materials || []).map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Seuil minimum</Label>
                <Input
                  type="number"
                  value={editingThreshold.threshold}
                  onChange={(e) => setEditingThreshold({ ...editingThreshold, threshold: e.target.value })}
                  placeholder="0"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingThreshold(null)}>
                Annuler
              </Button>
              <Button onClick={saveThreshold}>Sauvegarder</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Payment Method Edit Dialog */}
      {editingPaymentMethod && (
        <Dialog open={!!editingPaymentMethod} onOpenChange={() => setEditingPaymentMethod(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingPaymentMethod.id !== null
                  ? "Modifier le mode de paiement"
                  : "Ajouter un mode de paiement"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Libellé</Label>
                <Input
                  value={editingPaymentMethod.label}
                  onChange={(e) => setEditingPaymentMethod({ ...editingPaymentMethod, label: e.target.value })}
                  placeholder="Ex: Espèces, Chèque, Virement..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingPaymentMethod(null)}>
                Annuler
              </Button>
              <Button onClick={savePaymentMethod}>
                {editingPaymentMethod.id !== null ? "Modifier" : "Ajouter"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </DashboardLayout>
  );
};

export default Admin;
