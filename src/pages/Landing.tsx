import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Zap, BarChart3, Shield } from "lucide-react";

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
              A
            </div>
            <span className="text-xl font-semibold text-foreground">Azrou Sani SARL</span>
          </div>
          <Link to="/login">
            <Button>Se connecter</Button>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h1 className="text-5xl font-bold text-foreground mb-6">
          SIG Azrou Sani – Plateforme Intelligente de Gestion
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
          Système de gestion de niveau entreprise pour la distribution de matériaux de
          construction. Optimisez la logistique, l'inventaire, la facturation et la gestion de
          trésorerie avec des flux intelligents.
        </p>
        <div className="flex gap-4 justify-center">
          <Link to="/login">
            <Button size="lg" className="gap-2">
              Commencer
              <span>→</span>
            </Button>
          </Link>
          <Button size="lg" variant="outline">
            En savoir plus
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Opérations en Temps Réel</h3>
              <p className="text-muted-foreground">
                Gérez les commandes, livraisons et inventaire en temps réel avec une visibilité complète.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Analytique Intelligente</h3>
              <p className="text-muted-foreground">
                Tableaux de bord de direction avec métriques et rapports avancés pour une prise de décision éclairée.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Accès Basé sur les Rôles</h3>
              <p className="text-muted-foreground">
                Tableaux de bord dédiés pour Logistique, Inventaire, Facturation et Direction avec permissions granulaires.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Landing;
