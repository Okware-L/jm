import { redirect } from "next/navigation";
import { checkSuperadmin } from "@/lib/server/require-superadmin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const denial = await checkSuperadmin();

  if (denial === "unauthenticated") redirect("/signin");
  if (denial) redirect(`/signin?admin_denied=${denial}`);

  return <>{children}</>;
}
