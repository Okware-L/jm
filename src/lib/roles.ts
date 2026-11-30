export function roleToRoute(role: string | null | undefined, fallback = "/dashboard"): string {
  switch (role) {
    case "superadmin":        return "/admin";
    case "company_admin":     return "/company";
    case "worker":            return "/worker";
    case "client":            return "/client";
    case "funding_recipient": return "/funding";
    default:                  return fallback;
  }
}
