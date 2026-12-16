import { useBrand } from "@/hooks/use-me";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-gradient shadow-glow",
        className,
      )}
    >
      <svg viewBox="0 0 64 64" className="size-[62%]" aria-hidden="true">
        <path
          d="M18 20l14 26 14-26"
          fill="none"
          className="stroke-primary-foreground"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function BrandLockup({ className }: { className?: string }) {
  const brand = useBrand();
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <span className="font-display text-xl font-bold tracking-tight">{brand}</span>
    </span>
  );
}
