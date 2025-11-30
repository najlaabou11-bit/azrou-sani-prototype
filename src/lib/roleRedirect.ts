export const roleToRoute: Record<string, string> = {
  Logistique: "/logistique",
  Inventaire: "/inventory",
  Facturation: "/billing",
  Caisse: "/cashier",
  Direction: "/direction",
  Admin: "/admin",
};

export function getRouteForRole(role: string): string {
  return roleToRoute[role] || "/login";
}

