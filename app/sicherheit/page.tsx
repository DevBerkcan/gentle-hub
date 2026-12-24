import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions";
import { requireSignIn } from "@/lib/session";
import { MfaSetupWizard } from "@/components/auth/mfa-setup-wizard";
import { Logo } from "@/components/ui/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export const metadata: Metadata = { title: "Zwei-Faktor-Anmeldung", robots: { index: false, follow: false } };

/** First sign-in without a second factor ends up here; nothing else works until it is set up. */
export default async function SecuritySetupPage() {
  const { user } = await requireSignIn();
  if (!user.mfaSetupRequired) redirect("/settings");

  return (
    <main className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-[440px]">
        <div className="mb-6">
          <Logo />
        </div>
        <div className="rounded-[14px] border border-line bg-surface p-6 shadow-card sm:p-7">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">{user.email}</p>
          <h1 className="mt-2 font-display text-[24px] font-semibold tracking-[-0.03em] text-ink">Konto absichern</h1>
          <p className="mb-5 mt-1.5 text-[12.5px] leading-relaxed text-muted">
            GentleHub verlangt jetzt neben dem Passwort einen Code aus einer Authenticator-App. Du brauchst dein Handy und zwei Minuten.
          </p>
          <MfaSetupWizard doneHref="/" />
        </div>
        <form action={logoutAction} className="mt-4 text-center">
          <button type="submit" className="btn btn-ghost h-8 text-[11.5px]">
            Abmelden
          </button>
        </form>
      </div>
    </main>
  );
}
