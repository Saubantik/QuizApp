import { Download } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export default function AdminReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reports &amp; Data Exports</h1>
        <p className="text-sm text-muted-foreground">
          Download formula-injection-safe CSV, XLSX, and JSON exports authorized for administrators.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: "Question Bank (CSV)",
            desc: "All questions with category, difficulty, options, and answers.",
            href: "/api/admin/questions/export?format=csv",
          },
          {
            title: "Question Bank (XLSX)",
            desc: "Microsoft Excel spreadsheet formatted with sanitized cells.",
            href: "/api/admin/questions/export?format=xlsx",
          },
          {
            title: "Question Bank (JSON)",
            desc: "Structured JSON archive suitable for backup or migration.",
            href: "/api/admin/questions/export?format=json",
          },
        ].map((r) => (
          <Card key={r.title}>
            <CardHeader>
              <CardTitle>{r.title}</CardTitle>
              <CardDescription>{r.desc}</CardDescription>
            </CardHeader>
            <CardContent>
              <a
                href={r.href}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90"
              >
                <Download className="h-3.5 w-3.5" />
                Download Export
              </a>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
