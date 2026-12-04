import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-semibold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span>QuizApp</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Learn. Challenge. Improve. A full-stack intelligent quiz, examination, and
              learning management platform.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Platform</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/login" className="hover:text-foreground">Portal Selection</Link></li>
              <li><Link href="/login/user" className="hover:text-foreground">User Login</Link></li>
              <li><Link href="/login/admin" className="hover:text-foreground">Administrator Login</Link></li>
              <li><Link href="/register" className="hover:text-foreground">Create User Account</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Resources</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About QuizApp</Link></li>
              <li><Link href="/faq" className="hover:text-foreground">Help &amp; FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-foreground">Contact &amp; Feedback</Link></li>
              <li><Link href="/verify" className="hover:text-foreground">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-semibold">Governance</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms of Use</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} QuizApp — Learn. Challenge. Improve.</p>
          <p>Developed by Saubantik Das, Avidan Gilbert, Ayush Passi &amp; Pallab Sarkar</p>
        </div>
      </div>
    </footer>
  );
}
