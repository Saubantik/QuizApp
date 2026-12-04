import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Lock,
  MessageSquareText,
  Shield,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { formatLabel } from "@/lib/utils";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export const dynamic = "force-dynamic";

async function getLandingData() {
  try {
    const [categories, quizzes, questionCount, categoryCount, completedAttempts] =
      await Promise.all([
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: { displayOrder: "asc" },
          take: 8,
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            _count: { select: { questions: true } },
          },
        }),
        prisma.quiz.findMany({
          where: { publicationStatus: "PUBLISHED", isPublic: true },
          orderBy: { createdAt: "desc" },
          take: 4,
          include: {
            category: { select: { name: true } },
            _count: { select: { attempts: true } },
          },
        }),
        prisma.question.count({ where: { publicationStatus: "PUBLISHED" } }),
        prisma.category.count({ where: { isActive: true } }),
        prisma.attempt.count({
          where: { status: { in: ["GRADED", "PUBLISHED"] } },
        }),
      ]);

    return {
      dbConnected: true,
      categories,
      quizzes,
      questionCount,
      categoryCount,
      completedAttempts,
    };
  } catch {
    return {
      dbConnected: false,
      categories: [],
      quizzes: [],
      questionCount: 0,
      categoryCount: 0,
      completedAttempts: 0,
    };
  }
}

export default async function LandingPage() {
  const data = await getLandingData();

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <Badge className="mb-4">Learn. Challenge. Improve.</Badge>
                <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                  Intelligent Quizzes, Timed Examinations &amp; Personalized Learning
                </h1>
                <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  QuizApp is a complete educational assessment platform featuring an independent
                  question bank, timed examinations, automated and manual grading, personalized
                  analytics, and dedicated Learner and Administrator portals.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/register"
                    className="inline-flex h-11 items-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Start Learning
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/login/user"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-medium hover:bg-muted"
                  >
                    Explore Quizzes
                  </Link>
                  <Link
                    href="/login/admin"
                    className="inline-flex h-11 items-center gap-2 rounded-md border border-border bg-background px-5 text-sm font-medium hover:bg-muted"
                  >
                    <Shield className="h-4 w-4 text-primary" />
                    Administrator Portal
                  </Link>
                </div>

                {data.dbConnected ? (
                  <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-border pt-6">
                    <div>
                      <p className="text-2xl font-bold">{data.questionCount.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Published Questions</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{data.categoryCount}</p>
                      <p className="text-xs text-muted-foreground">Academic Categories</p>
                    </div>
                    <div>
                      <p className="text-2xl font-bold">{data.completedAttempts.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">Completed Attempts</p>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="lg:col-span-5">
                <Card className="border-border bg-background">
                  <CardHeader>
                    <CardTitle>Dual-Panel Architecture</CardTitle>
                    <CardDescription>
                      Strictly isolated portals with server-enforced role-based access control.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="rounded-lg border border-border bg-card p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <GraduationCap className="h-5 w-5 text-primary" />
                          <h3 className="font-semibold">Learner Panel</h3>
                        </div>
                        <Badge variant="secondary">Students</Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Custom quizzes, timed examinations, Q&amp;A and Stats review, score history,
                        performance analytics, flashcards, study planner, and Quiz Assistant.
                      </p>
                      <Link
                        href="/login/user"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Sign in as User <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    <div className="rounded-lg border border-border bg-card p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Shield className="h-5 w-5 text-foreground" />
                          <h3 className="font-semibold">Administrator Panel</h3>
                        </div>
                        <Badge variant="outline">Instructors &amp; Staff</Badge>
                      </div>
                      <p className="mt-1.5 text-xs text-muted-foreground">
                        Independent question bank management, bulk CSV/JSON/XLSX import, official
                        quizzes, scheduled examinations, manual grading, classrooms, and audit logs.
                      </p>
                      <Link
                        href="/login/admin"
                        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        Sign in as Administrator <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* Core Features */}
        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Engineered for Rigorous Assessment &amp; Measurable Growth
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Every score, timer, attempt snapshot, and examination deadline is securely enforced
              on the server and saved reliably across devices.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: BookOpenCheck,
                title: "Independent Question Bank",
                desc: "Zero external trivia APIs. Versioned questions across 33+ academic subjects with explanations, hints, and multiple answer types.",
              },
              {
                icon: ClipboardCheck,
                title: "Formal Examination System",
                desc: "Scheduled windows, server-enforced deadlines, manual descriptive grading, gradebook corrections, and controlled result publication.",
              },
              {
                icon: SlidersHorizontal,
                title: "Custom Quiz Builder & Modes",
                desc: "Classic, Practice, Speed, Survival, Endless, Adaptive, Review Mistakes, and Flashcard modes with real pool verification.",
              },
              {
                icon: BarChart3,
                title: "Performance Analytics",
                desc: "Score progression trends, category accuracy charts, topic mastery tracking, and downloadable CSV/XLSX reports.",
              },
              {
                icon: MessageSquareText,
                title: "Intelligent Quiz Assistant",
                desc: "Local-first assistant connected to your authorized performance records, weak topics, upcoming exams, and study recommendations.",
              },
              {
                icon: Lock,
                title: "Security & Auditability",
                desc: "Strong password protection, secure sessions, strict role-based access control, optional two-factor authentication, and full administrative audit trails.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title}>
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle>{f.title}</CardTitle>
                    <CardDescription>{f.desc}</CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Featured Categories */}
        {data.categories.length > 0 ? (
          <section id="categories" className="border-t border-border bg-card/50 py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">Featured Categories</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Live subjects available in the QuizApp question bank.
                  </p>
                </div>
                <Link
                  href="/login/user"
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Sign in to explore all {data.categoryCount} categories &rarr;
                </Link>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {data.categories.map((cat) => (
                  <Card key={cat.id}>
                    <CardHeader className="p-4">
                      <CardTitle className="text-sm">{cat.name}</CardTitle>
                      <CardDescription className="line-clamp-2 text-xs">
                        {cat.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="px-4 pb-4 pt-0">
                      <Badge variant="secondary">
                        {cat._count.questions} question{cat._count.questions === 1 ? "" : "s"}
                      </Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        {/* Featured Quizzes */}
        {data.quizzes.length > 0 ? (
          <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight">Featured Official Quizzes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Curated quizzes ready to attempt after signing in.
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.quizzes.map((qz) => (
                <Card key={qz.id} className="flex flex-col justify-between">
                  <CardHeader className="p-4">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Badge>{formatLabel(qz.mode)}</Badge>
                      {qz.difficulty ? (
                        <Badge variant="outline">{formatLabel(qz.difficulty)}</Badge>
                      ) : null}
                    </div>
                    <CardTitle className="text-sm">{qz.title}</CardTitle>
                    <CardDescription className="line-clamp-2 text-xs">
                      {qz.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 pt-0 text-xs text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>{qz.questionCount} questions</span>
                      <span>{qz._count.attempts} attempts</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        ) : null}

        {/* How it Works */}
        <section className="border-t border-border bg-card py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold tracking-tight">How QuizApp Works</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Create Your Account",
                  text: "Register securely in the User Portal or have an administrator provision your classroom and examinations.",
                },
                {
                  step: "02",
                  title: "Attempt Quizzes & Exams",
                  text: "Practice with custom configurations or complete scheduled assessments with server-enforced timers and autosave.",
                },
                {
                  step: "03",
                  title: "Analyze & Improve",
                  text: "Inspect Q&A explanations, track analytics, review mistakes with spaced repetition, and earn verifiable certificates.",
                },
              ].map((item) => (
                <div key={item.step} className="rounded-lg border border-border bg-background p-5">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Step {item.step}
                  </span>
                  <h3 className="mt-2 font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{item.text}</p>
                </div>
              ))}
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-background p-6">
              <div className="flex items-center gap-3">
                <Trophy className="h-6 w-6 text-primary" />
                <div>
                  <p className="font-semibold">Verify a QuizApp Certificate</p>
                  <p className="text-sm text-muted-foreground">
                    Enter a unique certificate verification code or scan a certificate QR code.
                  </p>
                </div>
              </div>
              <Link
                href="/verify"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
              >
                <CheckCircle2 className="h-4 w-4 text-success" />
                Verify Certificate
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
