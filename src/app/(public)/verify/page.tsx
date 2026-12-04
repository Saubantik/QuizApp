import { redirect } from "next/navigation";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { PublicFooter } from "@/components/layout/PublicFooter";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from "@/components/ui/primitives";

export const metadata = { title: "Verify Certificate" };

export default function VerifyIndexPage() {
  async function handleLookup(formData: FormData) {
    "use server";
    const code = String(formData.get("code") ?? "").trim();
    if (code) {
      redirect(`/verify/${encodeURIComponent(code)}`);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <PublicHeader />
      <main className="mx-auto max-w-lg flex-1 px-4 py-16 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Verify a QuizApp Certificate</CardTitle>
            <CardDescription>
              Enter the unique certificate verification code to confirm authenticity.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={handleLookup} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="code">Certificate Code</Label>
                <Input
                  id="code"
                  name="code"
                  placeholder="e.g. CERT-A1B2C3"
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Verify Authenticity
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
