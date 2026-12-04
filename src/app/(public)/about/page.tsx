import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

export const metadata = { title: "About QuizApp" };

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">About QuizApp</h1>
        <p className="mt-3 text-base text-muted-foreground">
          <strong>QuizApp — Learn. Challenge. Improve.</strong> is a full-stack intelligent quiz,
          examination, and learning management system engineered from scratch using Next.js,
          TypeScript, PostgreSQL, and Prisma ORM.
        </p>

        <div className="mt-8 grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Architecture &amp; Engineering Mission</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>
                QuizApp completely replaces legacy client-only quiz apps that relied on external
                trivia APIs and browser localStorage. Every question, attempt, score, examination
                schedule, classroom assignment, and learning metric is persisted in PostgreSQL and
                validated on the server.
              </p>
              <p>
                Two strictly separated environments — the <strong>Learner Panel</strong> and the{" "}
                <strong>Administrator Panel</strong> — ensure clean separation of learner workflows
                and institutional assessment administration.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Project Team Credits</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              <p className="mb-3">
                QuizApp was designed and developed as a university final-year engineering project by:
              </p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {["Saubantik Das", "Avidan Gilbert", "Ayush Passi", "Pallab Sarkar"].map((name) => (
                  <li
                    key={name}
                    className="rounded-md border border-border bg-background px-3 py-2 font-medium text-foreground"
                  >
                    {name}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
