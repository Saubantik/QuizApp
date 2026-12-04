import { prisma } from "@/lib/db/prisma";
import { Badge, Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function AdminSystemPage() {
  const start = Date.now();
  let dbHealthy = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch {
    dbHealthy = false;
  }
  const dbLatency = Date.now() - start;

  const [sessionCount, activeAttemptCount] = dbHealthy
    ? await Promise.all([
        prisma.session.count({ where: { revokedAt: null, expiresAt: { gt: new Date() } } }),
        prisma.attempt.count({ where: { status: "IN_PROGRESS" } }),
      ])
    : [0, 0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Health &amp; Diagnostics</h1>
        <p className="text-sm text-muted-foreground">
          Safe operational status indicators. Environment secrets and shell consoles are never exposed.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="PostgreSQL"
          value={dbHealthy ? "Healthy" : "Unreachable"}
          subtext={`Ping latency: ${dbLatency} ms`}
        />
        <StatCard
          label="Application Uptime"
          value={`${Math.floor(process.uptime())}s`}
          subtext={`Node.js ${process.version} runtime`}
        />
        <StatCard label="Active Sessions" value={sessionCount} />
        <StatCard label="In-Progress Attempts" value={activeAttemptCount} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Optional Service Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span>Redis Distributed Cache</span>
            <Badge variant={process.env.REDIS_URL ? "success" : "secondary"}>
              {process.env.REDIS_URL ? "Configured" : "Local In-Memory Fallback"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span>SMTP / Mailpit Delivery</span>
            <Badge variant={process.env.SMTP_HOST ? "success" : "secondary"}>
              {process.env.SMTP_HOST ? "Configured" : "Not Configured"}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span>Optional AI Assistant Provider</span>
            <Badge variant={process.env.AI_PROVIDER ? "success" : "secondary"}>
              {process.env.AI_PROVIDER ? "Configured" : "Local Deterministic Engine Active"}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
