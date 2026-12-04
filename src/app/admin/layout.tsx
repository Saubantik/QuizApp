import { requireAdminPage } from "@/lib/auth/session";
import { AdminShell } from "@/components/layout/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminPage();

  return (
    <AdminShell
      admin={{
        id: admin.id,
        fullName: admin.fullName,
        username: admin.username,
        email: admin.email,
      }}
    >
      {children}
    </AdminShell>
  );
}
