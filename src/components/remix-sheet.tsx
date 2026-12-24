import { Columns2, PictureInPicture2, Scissors, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { REMIX_MODES } from "@/lib/preview-data";
import { cn } from "@/lib/utils";

const ICONS: Record<(typeof REMIX_MODES)[number]["id"], LucideIcon> = {
  duet: Columns2,
  react: PictureInPicture2,
  stitch: Scissors,
};

export function RemixSheet({
  open,
  onOpenChange,
  creatorName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorName: string;
}) {
  const [mode, setMode] = useState<(typeof REMIX_MODES)[number]["id"]>("duet");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-w-lg rounded-t-3xl">
        <SheetHeader className="text-left">
          <SheetTitle>Duet or remix</SheetTitle>
          <SheetDescription>Make your own video with {creatorName}'s video. They are credited on it.</SheetDescription>
        </SheetHeader>
        <div role="radiogroup" aria-label="Remix style" className="mt-4 grid gap-2">
          {REMIX_MODES.map((item) => {
            const Icon = ICONS[item.id];
            const selected = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(item.id)}
                className={cn(
                  "grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border p-3 text-left transition-colors",
                  selected ? "border-primary bg-accent" : "border-border hover:bg-accent/50",
                )}
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{item.name}</span>
                  <span className="block text-sm text-muted-foreground">{item.text}</span>
                </span>
              </button>
            );
          })}
        </div>
        <Button className="mt-5 w-full bg-brand-gradient" disabled>
          Start recording
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Recording a duet or remix isn't switched on yet. This is a preview of how it will work.
        </p>
      </SheetContent>
    </Sheet>
  );
}
