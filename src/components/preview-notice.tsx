import { Info } from "lucide-react";

/** Shown on every screen that runs on sample content instead of saved data. */
export function PreviewNotice({ text }: { text?: string }) {
  return (
    <p
      role="note"
      className="mb-4 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2 rounded-xl border border-border bg-accent/50 px-3 py-2 text-xs text-accent-foreground"
    >
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>{text ?? "Sample preview: this screen shows example content, and nothing you do here is saved yet."}</span>
    </p>
  );
}
