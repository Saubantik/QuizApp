import Link from "next/link";
import { CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function VerifyCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cert = await prisma.certificate.findUnique({
    where: { verificationCode: decodeURIComponent(code) },
    select: {
      verificationCode: true,
      recipientName: true,
      assessmentTitle: true,
      scoreText: true,
      issuedAt: true,
      revokedAt: true,
      revokeReason: true,
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-xl flex-1 px-4 py-16 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Certificate Verification Result</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!cert ? (
              <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Certificate Not Found</p>
                  <p className="mt-1">
                    No certificate matches verification code <code>{code}</code>.
                  </p>
                </div>
              </div>
            ) : cert.revokedAt ? (
              <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-sm">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                <div>
                  <p className="font-semibold text-warning">Certificate Revoked</p>
                  <p className="mt-1 text-muted-foreground">
                    Certificate <code>{cert.verificationCode}</code> was revoked on{" "}
                    {cert.revokedAt.toUTCString()}.
                    {cert.revokeReason ? ` Reason: ${cert.revokeReason}` : ""}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-4 text-sm text-success">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span className="font-semibold">Valid &amp; Authentic QuizApp Certificate</span>
                </div>
                <dl className="grid gap-3 text-sm">
                  <div className="flex justify-between border-b border-border pb-2">
                    <dt className="text-muted-foreground">Verification Code</dt>
                    <dd className="font-mono font-semibold">{cert.verificationCode}</dd>
                  </div>
                  <div className="flex justify-between border-b border-border pb-2">
                    <dt className="text-muted-foreground">Recipient</dt>
                    <dd className="font-medium">{cert.recipientName}</dd>
                  </div>
                  <div className="flex justify-between border-b border-border pb-2">
                    <dt className="text-muted-foreground">Assessment</dt>
                    <dd className="font-medium">{cert.assessmentTitle}</dd>
                  </div>
                  <div className="flex justify-between border-b border-border pb-2">
                    <dt className="text-muted-foreground">Recorded Result</dt>
                    <dd><Badge variant="success">{cert.scoreText}</Badge></dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Issue Date (UTC)</dt>
                    <dd>{cert.issuedAt.toISOString().slice(0, 10)}</dd>
                  </div>
                </dl>
              </div>
            )}

            <div className="pt-2">
              <Link href="/verify" className="text-sm font-medium text-primary hover:underline">
                &larr; Check another certificate
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
