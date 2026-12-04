import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { UserShell } from "@/components/layout/UserShell";

export const dynamic = "force-dynamic";

export default async function UserPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUserPage();
  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return (
    <UserShell
      user={{
        id: user.id,
        fullName: user.fullName,
        username: user.username,
        email: user.email,
        level: user.level,
        xp: user.xp,
      }}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </UserShell>
  );
}
