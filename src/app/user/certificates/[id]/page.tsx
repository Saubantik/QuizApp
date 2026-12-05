import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { BadgeCheck } from "lucide-react";
import brandIcon from "@/app/icon.png";
import { prisma } from "@/lib/db/prisma";
import { requireUserPage } from "@/lib/auth/session";
import { PrintButton } from "@/components/quiz/PrintButton";

export const dynamic = "force-dynamic";

export default async function CertificatePrintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUserPage();
  const { id } = await params;

  const cert = await prisma.certificate.findFirst({
    where: { id, userId: user.id },
  });
  if (!cert) notFound();

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const verifyUrl = `${appUrl}/verify/${cert.verificationCode}`;
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 140, margin: 1 });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link href="/user/certificates" className="text-sm font-medium text-primary hover:underline">
          &larr; Back to My Certificates
        </Link>
        <PrintButton label="Print / Save Certificate PDF" />
      </div>

      {/* Frame-ready Certificate */}
      <div className="rounded-xl border-4 border-double border-primary/50 bg-card p-10 text-center shadow-sm sm:p-14">
        <Image
          src={brandIcon}
          alt="QuizApp"
          width={56}
          height={56}
          className="mx-auto mb-4 h-14 w-14 rounded-xl"
        />

        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          QuizApp — Learn. Challenge. Improve.
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          Certificate of Achievement
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">This is to certify that</p>

        <p className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {cert.recipientName}
        </p>

        <p className="mt-4 text-sm text-muted-foreground">
          has successfully completed the verified platform assessment
        </p>
        <p className="mt-1.5 text-xl font-semibold text-primary">{cert.assessmentTitle}</p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-success/15 px-4 py-1 text-sm font-semibold text-success">
          <BadgeCheck className="h-4 w-4" />
          Achieved Result: {cert.scoreText}
        </p>

        <div className="mt-10 flex flex-col items-center justify-between gap-6 border-t border-border pt-6 sm:flex-row">
          <div className="text-left text-xs text-muted-foreground">
            <p className="font-semibold text-foreground">Issued On (UTC)</p>
            <p>{cert.issuedAt.toISOString().slice(0, 10)}</p>
            <p className="mt-2 font-semibold text-foreground">Verification Code</p>
            <p className="font-mono">{cert.verificationCode}</p>
          </div>

          <div className="flex flex-col items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              alt={`QR verification for ${cert.verificationCode}`}
              className="h-24 w-24 rounded border border-border bg-white p-1"
            />
            <span className="mt-1 text-[10px] text-muted-foreground">
              Scan to verify authenticity
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
