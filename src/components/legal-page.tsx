import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { BrandLockup } from "@/components/brand-mark";
import { useBrand } from "@/hooks/use-me";
import { cn } from "@/lib/utils";

export type LegalSection = { heading: string; paragraphs: string[] };

const DOCS = [
  { to: "/terms", label: "Terms" },
  { to: "/privacy", label: "Privacy" },
  { to: "/guidelines", label: "Community guidelines" },
] as const;

/** Small row of links to the three policy pages. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Policies" className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {DOCS.map((doc) => (
        <Link key={doc.to} to={doc.to} className="hover:text-foreground hover:underline">
          {doc.label}
        </Link>
      ))}
    </nav>
  );
}

/** Shared layout for the Terms, Privacy and Community guidelines pages. `{brand}` in the text is replaced by the app name. */
export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  const brand = useBrand();
  const fill = (text: string) => text.replaceAll("{brand}", brand);
  return (
    <div className="mx-auto min-h-dvh w-full max-w-2xl px-5 py-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <Link to="/" aria-label={`${brand} home`}>
          <BrandLockup />
        </Link>
        <Link to="/" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Back
        </Link>
      </header>
      <main className="mt-10">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p role="note" className="mt-4 rounded-xl border border-border bg-accent/50 px-3 py-2 text-xs text-accent-foreground">
          Draft: this text is a starting point and has not been reviewed by a lawyer yet.
        </p>
        <p className="mt-5 text-muted-foreground">{fill(intro)}</p>
        {sections.map((section) => (
          <section key={section.heading} className="mt-8">
            <h2 className="text-lg font-bold">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {fill(paragraph)}
              </p>
            ))}
          </section>
        ))}
      </main>
      <footer className="mt-12 border-t border-border pt-5">
        <LegalLinks />
      </footer>
    </div>
  );
}
