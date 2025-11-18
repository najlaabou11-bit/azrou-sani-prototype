import { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Bell, Settings, LogOut, Package, Warehouse, FileText, Wallet, BarChart3, Shield, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";

interface DashboardLayoutProps {
  children: ReactNode;
  userName?: string;
  userRole?: string;
  currentModule?: string;
}

const DashboardLayout = ({
  children,
  userName = "Ahmed Logistique",
  userRole = "Logistique",
  currentModule = "Logistique",
}: DashboardLayoutProps) => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="w-72 bg-primary text-primary-foreground flex flex-col">
        {/* Logo Section */}
        <div className="p-6 border-b border-primary-foreground/10">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-primary-foreground/20 flex items-center justify-center font-bold text-lg">
              A
            </div>
            <div>
              <div className="font-semibold">Azrou Sani</div>
              <div className="text-xs text-primary-foreground/70">Plateforme SIG</div>
            </div>
          </div>
        </div>

        {/* User Info */}
        <div className="p-6 border-b border-primary-foreground/10">
          <div className="font-medium">{userName}</div>
          <div className="text-sm text-primary-foreground/70">{userRole}</div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2">
          <NavLink
            to="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <Package className="w-5 h-5" />
            <span>Logistique</span>
          </NavLink>
          <NavLink
            to="/inventory"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <Warehouse className="w-5 h-5" />
            <span>Inventaire</span>
          </NavLink>
          <NavLink
            to="/billing"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <FileText className="w-5 h-5" />
            <span>Facturation</span>
          </NavLink>
          <NavLink
            to="/cashier"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <Wallet className="w-5 h-5" />
            <span>Caisse</span>
          </NavLink>
          <NavLink
            to="/ceo"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <BarChart3 className="w-5 h-5" />
            <span>Direction</span>
          </NavLink>
          <NavLink
            to="/admin"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <Shield className="w-5 h-5" />
            <span>Admin</span>
          </NavLink>
          <NavLink
            to="/profile"
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-primary-foreground transition-all hover:bg-primary-foreground/10"
            activeClassName="bg-primary-foreground/10 font-medium"
          >
            <User className="w-5 h-5" />
            <span>Mon profil</span>
          </NavLink>
        </nav>

        {/* Logout */}
        <div className="p-4">
          <Button
            variant="ghost"
            className="w-full justify-start text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            onClick={() => navigate("/")}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Déconnexion
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 border-b bg-card flex items-center justify-between px-6">
          <h2 className="text-lg font-medium">Bienvenue, {userName}</h2>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate("/profile")}>
              <User className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon">
              <Settings className="w-5 h-5" />
            </Button>
            <Button onClick={() => navigate("/")} className="gap-2">
              <LogOut className="w-4 h-4" />
              Déconnexion
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
