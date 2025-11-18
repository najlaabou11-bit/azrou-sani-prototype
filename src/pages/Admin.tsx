import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerTrigger } from "@/components/ui/drawer";
import { Eye } from "lucide-react";

type User = {
  name: string;
  email: string;
  role: string;
  status: string;
  phone: string;
  department: string;
  createdAt: string;
};

const Admin = () => {
  const users: User[] = [
    { name: "Ahmed Logistique", email: "logistics@azrousani.com", role: "Logistique", status: "Actif", phone: "+212 6 12 34 56 78", department: "Logistique", createdAt: "2024-01-15" },
    { name: "Fatima Inventaire", email: "inventory@azrousani.com", role: "Inventaire", status: "Actif", phone: "+212 6 23 45 67 89", department: "Inventaire", createdAt: "2024-02-01" },
    { name: "Mohammed Facturation", email: "billing@azrousani.com", role: "Facturation", status: "Actif", phone: "+212 6 34 56 78 90", department: "Facturation", createdAt: "2024-02-10" },
    { name: "Aisha Caisse", email: "cashier@azrousani.com", role: "Caisse", status: "Actif", phone: "+212 6 45 67 89 01", department: "Caisse", createdAt: "2024-02-15" },
    { name: "Karim Direction", email: "ceo@azrousani.com", role: "Direction", status: "Actif", phone: "+212 6 56 78 90 12", department: "Direction", createdAt: "2024-01-01" },
    { name: "Sara Admin", email: "admin@azrousani.com", role: "Admin", status: "Actif", phone: "+212 6 67 89 01 23", department: "Admin", createdAt: "2024-01-01" },
    { name: "Hassan Ancien", email: "old.user@azrousani.com", role: "Logistique", status: "Inactif", phone: "+212 6 11 11 11 11", department: "Logistique", createdAt: "2023-06-01" },
  ];

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const finishedGoods = [
    { product: "Hourdi", unit: "par pièce" },
    { product: "Béton", unit: "par m³" },
    { product: "Poutrelle", unit: "par poutrelle" },
    { product: "Brique", unit: "par pièce" },
  ];

  const vatSettings = [
    { type: "Standard", rate: "20%" },
    { type: "Réduit", rate: "10%" },
    { type: "Zéro", rate: "0%" },
  ];

  const rawMaterialThresholds = [
    { material: "Ciment", threshold: "2,000 kg" },
    { material: "Sable", threshold: "3,000 m³" },
    { material: "Gravier", threshold: "2,500 m³" },
    { material: "Eau", threshold: "1,000 L" },
    { material: "Pétrel", threshold: "100 L" },
  ];

  const paymentMethods = [
    { code: "ESP", label: "Espèces" },
    { code: "CHQ", label: "Chèque" },
    { code: "VIR", label: "Virement" },
    { code: "CART", label: "Carte" },
  ];

  const rolesPermissions = [
    { role: "Logistique", modules: "Gérer les commandes clients et statuts de livraison. Voir le stock produits finis.", actions: "Créer/modifier commandes, suivre livraisons, consulter stock" },
    { role: "Inventaire", modules: "Gérer stock matières premières et produits finis. Suivre les demandes de production, lancement et validation.", actions: "Gérer stocks, lancer/valider production, réceptions fournisseurs" },
    { role: "Facturation", modules: "Créer / modifier les factures clients. Enregistrer les paiements reçus (côté facturation).", actions: "Créer factures, enregistrer paiements, suivre créances" },
    { role: "Caisse", modules: "Gérer le journal de caisse. Enregistrer tous les mouvements de trésorerie.", actions: "Enregistrer entrées/sorties, gérer justificatifs, réconciliation" },
    { role: "Direction", modules: "Accès en lecture aux tableaux de bord, KPI, rapports.", actions: "Consulter KPI, rapports, analyses (lecture seule)" },
    { role: "Admin", modules: "Gérer les utilisateurs, rôles, paramètres système. Intervention exceptionnelle sur les données (corrections).", actions: "Gérer utilisateurs, paramètres, corrections données" },
  ];

  const handleUserClick = (user: User) => {
    setSelectedUser(user);
    setDrawerOpen(true);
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Admin</h1>
          <p className="text-muted-foreground">
            Gestion des utilisateurs et paramètres système
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Utilisateurs</CardTitle>
            <CardDescription>Liste des utilisateurs du système</CardDescription>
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
                {users.map((user, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">{user.name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{user.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={user.status === "Actif" ? "default" : "secondary"}>
                        {user.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => handleUserClick(user)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Voir détails
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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
            <div className="space-y-6">
              {/* Produits finis */}
              <div>
                <h3 className="font-semibold mb-3">Produits finis</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produit</TableHead>
                      <TableHead>Unité</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {finishedGoods.map((good, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{good.product}</TableCell>
                        <TableCell className="text-muted-foreground">{good.unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paramètres TVA */}
              <div>
                <h3 className="font-semibold mb-3">Paramètres TVA</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Type</TableHead>
                      <TableHead>Taux (%)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vatSettings.map((vat, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{vat.type}</TableCell>
                        <TableCell>{vat.rate}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Seuils minimum matières premières */}
              <div>
                <h3 className="font-semibold mb-3">Seuils minimum matières premières</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Matière première</TableHead>
                      <TableHead>Seuil minimum</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawMaterialThresholds.map((threshold, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{threshold.material}</TableCell>
                        <TableCell>{threshold.threshold}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Modes de paiement */}
              <div>
                <h3 className="font-semibold mb-3">Modes de paiement</h3>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Libellé</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paymentMethods.map((method, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{method.code}</TableCell>
                        <TableCell>{method.label}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rôles & permissions</CardTitle>
            <CardDescription>Documentation des rôles et permissions (lecture seule)</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rôle</TableHead>
                  <TableHead>Modules principaux</TableHead>
                  <TableHead>Actions clés</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rolesPermissions.map((role, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="font-medium">
                      <Badge variant="outline">{role.role}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{role.modules}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{role.actions}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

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
              <div className="space-y-6">
                {/* Informations personnelles */}
                <Card>
                  <CardHeader>
                    <CardTitle>Informations personnelles</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Nom complet</Label>
                      <Input value={selectedUser.name} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>E-mail</Label>
                      <Input value={selectedUser.email} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Téléphone</Label>
                      <Input value={selectedUser.phone} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Département</Label>
                      <Input value={selectedUser.department} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Date de création du compte</Label>
                      <Input value={selectedUser.createdAt} readOnly />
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
                      <Select value={selectedUser.role} disabled>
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
                          const hasAccess = getModuleAccess(selectedUser.role).includes(module);
                          return (
                            <div key={module} className="flex items-center space-x-2">
                              <Checkbox checked={hasAccess} disabled />
                              <Label className="font-normal">{module}</Label>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Statut du compte</Label>
                      <div>
                        <Badge variant={selectedUser.status === "Actif" ? "default" : "secondary"}>
                          {selectedUser.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </DashboardLayout>
  );
};

export default Admin;
