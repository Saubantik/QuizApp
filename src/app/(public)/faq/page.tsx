import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export const metadata = { title: "Help & FAQ" };

const FAQS = [
  {
    q: "How are User and Administrator accounts separated?",
    a: "QuizApp provides dedicated login portals (/login/user and /login/admin) and server-enforced Role-Based Access Control. Public registration only creates USER accounts. Administrators are provisioned securely via the CLI command `npm run admin:create` or by an existing administrator.",
  },
  {
    q: "Where do QuizApp questions come from?",
    a: "QuizApp does not use Open Trivia Database or external trivia APIs. All questions are stored in QuizApp's independent PostgreSQL question bank and managed through the Administrator Panel with versioning and review workflows.",
  },
  {
    q: "How are quiz scores and timers enforced?",
    a: "All deadlines and scoring calculations run strictly on the backend. Refreshing the browser restores your saved progress and remaining server time without resetting the countdown.",
  },
  {
    q: "Does the Quiz Assistant require a paid AI API key?",
    a: "No. The default Quiz Assistant runs completely locally using intent detection and authorized PostgreSQL queries for your scores, weak topics, upcoming exams, and assignments.",
  },
  {
    q: "How do I verify a certificate?",
    a: "Visit the Verify Certificate page (/verify) and enter the unique verification code printed on the certificate or scan its QR code.",
  },
];

export default function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Help &amp; Frequently Asked Questions</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Answers to common questions about QuizApp accounts, quizzes, examinations, and privacy.
        </p>
        <div className="mt-8 space-y-4">
          {FAQS.map((item) => (
            <Card key={item.q}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{item.q}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{item.a}</CardContent>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
