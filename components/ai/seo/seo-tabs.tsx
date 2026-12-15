"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "", label: "Website-Check" },
  { href: "/einrichtung", label: "Einrichtung" },
  { href: "/keywords", label: "Keywords" },
  { href: "/ki", label: "KI-Sichtbarkeit" },
  { href: "/profil", label: "Unternehmensprofil" },
  { href: "/inhalte", label: "Inhalte" },
];

export function SeoTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const base = `/ai/seo/${projectId}`;
  return (
    <nav aria-label="SEO-Bereiche" className="flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((tab) => {
        const href = base + tab.href;
        const active = tab.href === "" ? pathname === base : pathname.startsWith(href);
        return (
          <Link
            key={tab.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 px-3 py-2 text-[12.5px] font-semibold",
              active ? "border-violet-600 text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
