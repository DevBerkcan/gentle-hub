import type { DevConfig } from "@/lib/types";
import { cn } from "@/lib/cn";

/** What has to be set once so the team can create repos, let Claude Code build and Vercel show previews. */
export function DevSetupGuide({ config, open }: { config: DevConfig; open: boolean }) {
  const steps: { done: boolean | null; title: string; text: React.ReactNode }[] = [
    {
      done: config.github,
      title: "GitHub-Token und Organisation",
      text: (
        <>
          Fine-grained Token der GitHub-Organisation mit Zugriff auf alle Repos (Administration, Contents, Issues, Pull requests, Workflows: Lesen und Schreiben; Checks, Deployments: Lesen).
          In <code>deploy-secrets\appsettings.secrets.local.json</code> als <code>GitHub:Token</code> und <code>GitHub:Owner</code> eintragen, dann deployen.
          {config.owner && <> Aktuell: <strong>{config.owner}</strong>.</>}
        </>
      ),
    },
    {
      done: null,
      title: "Claude Code in GitHub",
      text: (
        <>
          Die Claude GitHub App für die Organisation installieren (github.com/apps/claude) und <code>ANTHROPIC_API_KEY</code> als Organisations-Secret für Actions hinterlegen.
          Den Schlüssel trägst du selbst bei GitHub ein, nicht hier.
        </>
      ),
    },
    {
      done: config.vercel,
      title: "Vercel",
      text: (
        <>
          Vercel-Token (Team-Scope) als <code>Vercel:Token</code> und die Team-ID als <code>Vercel:TeamId</code> eintragen. Der Vercel GitHub App Zugriff auf alle Repos der Organisation geben, damit jeder Pull Request eine Vorschau bekommt.
        </>
      ),
    },
  ];

  return (
    <details className="card p-4" open={open}>
      <summary className="cursor-pointer list-none text-[12.5px] font-semibold text-ink">
        Einrichtung {config.github && config.vercel ? "(fertig)" : "(einmalig)"}
      </summary>
      <ol className="mt-3 flex flex-col gap-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10.5px] font-semibold",
                step.done === true ? "bg-emerald-100 text-emerald-800" : step.done === false ? "bg-amber-100 text-amber-800" : "bg-surface-2 text-muted",
              )}
            >
              {step.done ? "✓" : index + 1}
            </span>
            <div className="min-w-0 text-[11.5px] text-muted">
              <p className="font-semibold text-ink">{step.title}</p>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[10.5px] text-muted">Optional: <code>DevTeam:Model</code> legt fest, mit welchem Claude-Modell gebaut wird (Standard claude-sonnet-5-5).</p>
    </details>
  );
}
