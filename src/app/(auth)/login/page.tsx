import Link from "next/link";
import { ArrowRight, GraduationCap, Shield } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export const metadata = { title: "Select Login Portal" };

export default function LoginPortalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto flex max-w-4xl flex-1 flex-col justify-center px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Sign In to QuizApp</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose the portal corresponding to your account role. Account roles are strictly
            verified on the server.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between border-primary/30">
            <CardHeader>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GraduationCap className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">User Portal</CardTitle>
              <CardDescription>
                For learners and students taking quizzes, formal examinations, classroom
                assignments, analytics, flashcards, and Quiz Assistant.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Link
                href="/login/user"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Sign in as User
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex h-10 w-full items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted"
              >
                Create User Account
              </Link>
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-foreground text-background">
                <Shield className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl">Administrator Portal</CardTitle>
              <CardDescription>
                For authorized administrators managing the question bank, official quizzes,
                examinations, manual grading, classrooms, users, and audit logs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <Link
                href="/login/admin"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-medium text-background hover:bg-foreground/90"
              >
                Sign in as Administrator
                <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="text-center text-xs text-muted-foreground">
                Administrator accounts cannot be publicly registered.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
