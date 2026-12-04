import Link from "next/link";
import QRCode from "qrcode";
import { BadgeCheck } from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

export default async function UserCertificatesPage() {
  const user = await requireUserPage();
  const certs = await prisma.certificate.findMany({
    where: { userId: user.id },
    orderBy: { issuedAt: "desc" },
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const certsWithQr = await Promise.all(
    certs.map(async (c) => ({
      ...c,
      qrDataUrl: await QRCode.toDataURL(`${appUrl}/verify/${c.verificationCode}`, {
        width: 110,
        margin: 1,
      }),
    }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Certificates</h1>
        <p className="text-sm text-muted-foreground">
          Verifiable completion certificates with unique QR verification codes.
        </p>
      </div>

      {certsWithQr.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted-foreground">
            You have not earned any certificates yet. Score 70% or above on an official quiz or pass a certificate-eligible examination!
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {certsWithQr.map((c) => (
            <Card key={c.id} className="border-primary/30">
              <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-primary">
                    <BadgeCheck className="h-4 w-4" />
                    <span className="text-xs font-semibold uppercase">QuizApp Certificate</span>
                  </div>
                  <CardTitle className="mt-1">{c.assessmentTitle}</CardTitle>
                  <CardDescription>
                    Awarded to <strong>{c.recipientName}</strong>
                  </CardDescription>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.qrDataUrl}
                  alt={`QR verification for ${c.verificationCode}`}
                  className="h-20 w-20 rounded border border-border bg-white p-1"
                />
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <div>
                  <Badge variant={c.revokedAt ? "destructive" : "success"}>{c.scoreText}</Badge>
                  <span className="ml-2 font-mono">{c.verificationCode}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/user/certificates/${c.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    Print / PDF
                  </Link>
                  <Link
                    href={`/verify/${c.verificationCode}`}
                    className="font-medium text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Verify &rarr;
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
