import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/lib/supabase";
import { getRouteForRole } from "@/lib/roleRedirect";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

      if (authError) {
        toast.error("Email ou mot de passe incorrect");
        setLoading(false);
        return;
      }

      if (!authData.user) {
        toast.error("Erreur d'authentification");
        setLoading(false);
        return;
      }

      // Query profiles table to get role and status
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, active")
        .eq("id", authData.user.id)
        .single();

      if (profileError || !profile) {
        toast.error("Utilisateur non trouvé");
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      // Check if user is active
      if (!profile.active) {
        toast.error("Ce compte est inactif.");
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      // Redirect based on role
      const route = getRouteForRole(profile.role);
      navigate(route);
    } catch (error) {
      console.error("Login error:", error);
      toast.error("Erreur lors de la connexion");
      setLoading(false);
    }
  };

  const demoAccounts = [
    { email: "logistics@azrousani.com", password: "Logistique2025!" },
    { email: "inventory@azrousani.com", password: "Inventaire2025!" },
    { email: "billing@azrousani.com", password: "Facturation2025!" },
    { email: "cashier@azrousani.com", password: "Caissier2025!" },
    { email: "ceo@azrousani.com", password: "Direction2025!" },
    { email: "admin@azrousani.com", password: "Admin2025!" },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4">
          <div className="flex items-center gap-3 justify-center">
            <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              A
            </div>
            <span className="text-2xl font-semibold">Azrou Sani SARL</span>
          </div>
          <div>
            <CardTitle className="text-2xl">Bienvenue</CardTitle>
            <CardDescription>Connectez-vous à votre compte SIG</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                placeholder="utilisateur@azrousani.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connexion...
                </>
              ) : (
                "Se connecter"
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t">
            <p className="text-sm font-medium text-muted-foreground mb-4">
              Comptes de démonstration :
            </p>
            <div className="space-y-3">
              {demoAccounts.map((account, idx) => (
                <div key={idx} className="text-sm font-mono">
                  <div className="font-medium text-foreground">{account.email}</div>
                  <div className="text-muted-foreground">Mot de passe: {account.password}</div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
