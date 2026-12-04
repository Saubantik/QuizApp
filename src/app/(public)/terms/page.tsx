import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export const metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-3xl flex-1 space-y-5 px-4 py-12 sm:px-6 text-sm text-muted-foreground">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Terms of Use</h1>
        <p>
          By registering for QuizApp, you agree to use the platform honestly for learning and
          assessment purposes, respect examination rules, and refrain from attempting unauthorized
          access or automated abuse.
        </p>
        <p>
          Certificates issued by QuizApp reflect completion of configured platform assessments and
          do not imply formal third-party institutional accreditation unless explicitly stated by
          your institution.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
