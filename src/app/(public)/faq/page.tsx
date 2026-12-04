import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export const metadata = { title: "Help & FAQ" };

const FAQS = [
  {
    q: "How are Learner and Administrator accounts separated?",
    a: "QuizApp provides dedicated Learner and Administrator portals backed by server-enforced Role-Based Access Control. Public registration creates Learner accounts only, while Administrator accounts are provisioned exclusively by authorized system administrators.",
  },
  {
    q: "Where do QuizApp questions come from?",
    a: "QuizApp does not rely on external trivia feeds. All questions are curated and stored in QuizApp's independent question bank, managed through the Administrator Panel with versioning and editorial review workflows.",
  },
  {
    q: "How are quiz scores and timers enforced?",
    a: "All deadlines and scoring calculations run strictly on the server. Refreshing the browser restores your saved progress and remaining server time without resetting the countdown.",
  },
  {
    q: "Does the Quiz Assistant require a paid AI API key?",
    a: "No. The built-in Quiz Assistant works out of the box using your authorized QuizApp learning records to report scores, weak topics, upcoming exams, and assignments.",
  },
  {
    q: "How do I verify a certificate?",
    a: "Open the Verify Certificate page from the footer and enter the unique verification code printed on the certificate or scan its QR code.",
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
