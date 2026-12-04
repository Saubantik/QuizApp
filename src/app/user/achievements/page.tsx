import { Award, Lock } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { LearningGoalsPanel } from "@/components/quiz/LearningGoalsPanel";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function UserAchievementsPage() {
  const user = await requireUserPage();
  const [allAchievements, unlocked] = await Promise.all([
    prisma.achievement.findMany({ orderBy: { xpReward: "asc" } }),
    prisma.userAchievement.findMany({
      where: { userId: user.id },
      select: { achievementId: true, unlockedAt: true },
    }),
  ]);

  const unlockedMap = new Map(unlocked.map((u) => [u.achievementId, u.unlockedAt]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Achievements &amp; Learning Goals</h1>
        <p className="text-sm text-muted-foreground">
          Unlocked {unlocked.length} of {allAchievements.length} educational milestones.
        </p>
      </div>

      <LearningGoalsPanel />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allAchievements.map((ach) => {
          const unlockedAt = unlockedMap.get(ach.id);
          return (
            <Card key={ach.id} className={unlockedAt ? "border-primary/40" : "opacity-75"}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {unlockedAt ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
                  </span>
                  <Badge variant={unlockedAt ? "success" : "secondary"}>
                    +{ach.xpReward} XP
                  </Badge>
                </div>
                <CardTitle className="pt-2 text-base">{ach.name}</CardTitle>
                <CardDescription className="text-xs">{ach.description}</CardDescription>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {unlockedAt
                  ? `Unlocked on ${unlockedAt.toISOString().slice(0, 10)}`
                  : "Locked — keep learning to earn this badge"}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
