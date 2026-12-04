import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";

export const metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-3xl flex-1 space-y-5 px-4 py-12 sm:px-6 text-sm text-muted-foreground">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Privacy Information</h1>
        <p>
          QuizApp collects only the information necessary to authenticate your account, persist your
          quiz and examination attempts, compute analytics, and issue eligible certificates.
        </p>
        <h2 className="text-lg font-semibold text-foreground">Data Security</h2>
        <p>
          Passwords are hashed using Argon2id and never stored or displayed in plaintext. Sessions
          use HTTP-only cookies backed by revocable database records.
        </p>
        <h2 className="text-lg font-semibold text-foreground">User Controls</h2>
        <p>
          From Profile &amp; Settings you may control profile visibility, export your personal data,
          revoke active sessions, or request account deletion.
        </p>
      </main>
      <PublicFooter />
    </div>
  );
}
