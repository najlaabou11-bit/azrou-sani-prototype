import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { getRouteForRole } from "@/lib/roleRedirect";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: string[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const location = useLocation();

  useEffect(() => {
    checkAuth();
  }, [location.pathname]);

  const checkAuth = async () => {
    try {
      // Check Supabase session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setRedirectTo("/login");
        setLoading(false);
        return;
      }

      // Fetch profile from profiles table
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, active")
        .eq("id", session.user.id)
        .single();

      if (profileError || !profile) {
        setRedirectTo("/login");
        setLoading(false);
        return;
      }

      // Check if user is active
      if (!profile.active) {
        setRedirectTo("/login");
        setLoading(false);
        return;
      }

      const userRole = profile.role;

      // Admin bypasses all restrictions
      if (userRole === "Admin") {
        setAuthorized(true);
        setLoading(false);
        return;
      }

      // If allowedRoles is specified, check if user role is in the list
      if (allowedRoles && allowedRoles.length > 0) {
        if (!allowedRoles.includes(userRole)) {
          // Redirect to user's default route
          setRedirectTo(getRouteForRole(userRole));
          setLoading(false);
          return;
        }
      }

      setAuthorized(true);
      setLoading(false);
    } catch (error) {
      console.error("Error checking auth:", error);
      setRedirectTo("/login");
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Vérification de l'autorisation...</span>
      </div>
    );
  }

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  if (!authorized) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

