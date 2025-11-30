import { ReactNode, useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Bell, Settings, LogOut, Package, Warehouse, FileText, Wallet, BarChart3, Shield, User } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { supabase } from "@/lib/supabase";
import { Loader2 } from "lucide-react";

interface DashboardLayoutProps {
  children: ReactNode;
  userName?: string;
  userRole?: string;
  currentModule?: string;
}

const visibility: Record<string, string[]> = {
  Logistique: ["logistique"],
  Inventaire: ["inventory"],
  Facturation: ["billing"],
  Caisse: ["cashier"],
  Direction: ["direction"],
  Admin: ["logistique", "inventory", "billing", "cashier", "direction", "admin"],
};

const moduleTitles: Record<string, string> = {
  "/logistique": "Logistique",
  "/dashboard": "Logistique",
  "/inventory": "Inventaire",
  "/billing": "Facturation",
  "/cashier": "Caisse",
  "/direction": "Direction",
  "/ceo": "Direction",
  "/admin": "Admin",
};

const DashboardLayout = ({
  children,
  userName = "",
  userRole = "",
  currentModule = "",
}: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentUserRole, setCurrentUserRole] = useState<string>("");
  const [currentUserName, setCurrentUserName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    loadUserInfo();
  }, []);

  const loadUserInfo = async () => {
    try {
      const { data: { session: currentSession }, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError || !currentSession?.user) {
        navigate("/login");
        setLoading(false);
        return;
      }

      setSession(currentSession);

      const userId = currentSession.user.id;

      // Query profiles table by auth user id
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, active, name, full_name")
        .eq("id", userId)
        .single();

      if (profileError || !profile) {
        // Fallback to user metadata if profile missing
        const fallbackName = currentSession.user.user_metadata?.full_name || currentSession.user.email || "";
        setCurrentUserName(fallbackName);
        setCurrentUserRole("");
        setLoading(false);
        return;
      }

      // Use profile data
      const displayName = profile.name || profile.full_name || currentSession.user.user_metadata?.full_name || currentSession.user.email || "";
      setCurrentUserRole(profile.role || "");
      setCurrentUserName(displayName);
    } catch (error) {
      console.error("Error loading user info:", error);
      // Fallback to session if available
      if (session?.user) {
        const fallbackName = session.user.user_metadata?.full_name || session.user.email || "";
        setCurrentUserName(fallbackName);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/login");
  };

  const role = currentUserRole || userRole;
  const displayName = currentUserName || userName || session?.user?.user_metadata?.full_name || session?.user?.email || "";
  const visibleModules = visibility[role] || [];
  const currentModuleTitle = moduleTitles[location.pathname] || "";

  const shouldShowModule = (modulePath: string) => {
    const moduleMap: Record<string, string> = {
      "/logistique": "logistique",
      "/dashboard": "logistique", // Alias
      "/inventory": "inventory",
      "/billing": "billing",
      "/cashier": "cashier",
      "/direction": "direction",
      "/ceo": "direction", // Alias
      "/admin": "admin",
    };
    const moduleKey = moduleMap[modulePath];
    return visibleModules.includes(moduleKey || "");
  };

  return (
    <div className="min-h-screen flex bg-gray-50">
      {/* Sidebar */}
      <aside className="w-72 bg-gradient-to-b from-primary to-primary/95 text-primary-foreground flex flex-col shadow-soft-lg">
        {/* Logo Section */}
        <div className="p-6 border-b border-primary-foreground/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center font-bold text-xl shadow-soft">
              A
            </div>
            <div>
              <div className="font-bold text-lg">Azrou Sani</div>
              <div className="text-xs text-primary-foreground/80 font-medium">Plateforme SIG</div>
            </div>
          </div>
        </div>

        {/* Module Title */}
        <div className="px-6 py-4 border-b border-primary-foreground/10">
          <div className="font-bold text-xl text-primary-foreground">
            {currentModuleTitle}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1.5">
          {shouldShowModule("/logistique") && (
            <NavLink
              to="/logistique"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <Package className="w-5 h-5" />
              <span>Logistique</span>
            </NavLink>
          )}
          {shouldShowModule("/inventory") && (
            <NavLink
              to="/inventory"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <Warehouse className="w-5 h-5" />
              <span>Inventaire</span>
            </NavLink>
          )}
          {shouldShowModule("/billing") && (
            <NavLink
              to="/billing"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <FileText className="w-5 h-5" />
              <span>Facturation</span>
            </NavLink>
          )}
          {shouldShowModule("/cashier") && (
            <NavLink
              to="/cashier"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <Wallet className="w-5 h-5" />
              <span>Caisse</span>
            </NavLink>
          )}
          {shouldShowModule("/direction") && (
            <NavLink
              to="/direction"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <BarChart3 className="w-5 h-5" />
              <span>Direction</span>
            </NavLink>
          )}
          {shouldShowModule("/admin") && (
            <NavLink
              to="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
              activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
            >
              <Shield className="w-5 h-5" />
              <span>Admin</span>
            </NavLink>
          )}
          {/* Always show Mon profil */}
          <NavLink
            to="/profile"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-primary-foreground transition-all hover:bg-primary-foreground/15 hover:shadow-soft"
            activeClassName="bg-primary-foreground/20 font-semibold shadow-soft"
          >
            <User className="w-5 h-5" />
            <span>Mon profil</span>
          </NavLink>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 border-b border-gray-200 bg-white flex items-center justify-between px-8 shadow-soft">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{currentModuleTitle}</h2>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => navigate("/profile")}>
              <User className="w-5 h-5" />
            </Button>
            <Button onClick={handleLogout} variant="outline" className="gap-2 ml-2">
              <LogOut className="w-4 h-4" />
              Déconnexion
            </Button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
