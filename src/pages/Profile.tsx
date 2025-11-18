import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

const Profile = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Mon profil</h1>
          <p className="text-muted-foreground">
            Gérer vos informations personnelles et de connexion.
          </p>
        </div>

        {/* Informations personnelles */}
        <Card>
          <CardHeader>
            <CardTitle>Informations personnelles</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullname">Nom complet</Label>
              <Input id="fullname" placeholder="Votre nom complet" defaultValue="Ahmed Logistique" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input id="email" type="email" placeholder="votre@email.com" defaultValue="logistics@azrousani.com" disabled className="bg-muted" />
              <p className="text-xs text-muted-foreground">L'e-mail est géré par l'administrateur</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Téléphone</Label>
              <Input id="phone" type="tel" placeholder="+212 6 12 34 56 78" defaultValue="+212 6 12 34 56 78" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">Département</Label>
              <Select defaultValue="logistique" disabled>
                <SelectTrigger id="department">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="logistique">Logistique</SelectItem>
                  <SelectItem value="inventaire">Inventaire</SelectItem>
                  <SelectItem value="facturation">Facturation</SelectItem>
                  <SelectItem value="caisse">Caisse</SelectItem>
                  <SelectItem value="direction">Direction</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Le département est géré par l'administrateur</p>
            </div>
          </CardContent>
        </Card>

        {/* Préférences */}
        <Card>
          <CardHeader>
            <CardTitle>Préférences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="language">Langue de l'interface</Label>
              <Select defaultValue="francais">
                <SelectTrigger id="language">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="francais">Français</SelectItem>
                  <SelectItem value="anglais">Anglais</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="timezone">Fuseau horaire</Label>
              <Select defaultValue="casablanca">
                <SelectTrigger id="timezone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="casablanca">Casablanca (UTC+1)</SelectItem>
                  <SelectItem value="paris">Paris (UTC+1)</SelectItem>
                  <SelectItem value="london">London (UTC+0)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-4">
              <Label>Notifications</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notif-email" className="text-sm font-normal">Notifications par e-mail</Label>
                    <p className="text-xs text-muted-foreground">Recevoir des notifications par e-mail</p>
                  </div>
                  <Switch id="notif-email" defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notif-browser" className="text-sm font-normal">Notifications navigateur</Label>
                    <p className="text-xs text-muted-foreground">Recevoir des notifications dans le navigateur</p>
                  </div>
                  <Switch id="notif-browser" defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="notif-orders" className="text-sm font-normal">Alertes commandes</Label>
                    <p className="text-xs text-muted-foreground">Être alerté des nouvelles commandes</p>
                  </div>
                  <Switch id="notif-orders" defaultChecked />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sécurité */}
        <Card>
          <CardHeader>
            <CardTitle>Sécurité</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current-password">Mot de passe actuel</Label>
              <Input id="current-password" type="password" placeholder="••••••••" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">Nouveau mot de passe</Label>
              <Input id="new-password" type="password" placeholder="••••••••" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmer le nouveau mot de passe</Label>
              <Input id="confirm-password" type="password" placeholder="••••••••" />
            </div>
            <Button onClick={() => {}}>Mettre à jour le mot de passe</Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;

