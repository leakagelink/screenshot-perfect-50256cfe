import { Camera } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { MAX_IMAGE_BYTES } from "@/lib/rules";
import { cn } from "@/lib/utils";

/** Round (avatar) or wide (cover) image chooser with a live preview. Uploading is left to the caller. */
export function ImagePicker({
  label,
  current,
  shape,
  onPick,
}: {
  label: string;
  current: string | null;
  shape: "avatar" | "cover";
  onPick: (file: File) => void;
}) {
  const id = useId();
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const shown = preview ?? current;

  return (
    <label
      htmlFor={id}
      className={cn(
        "group relative flex cursor-pointer items-center justify-center overflow-hidden border border-dashed border-border bg-muted text-muted-foreground",
        shape === "avatar" ? "size-24 rounded-full" : "h-28 w-full rounded-2xl",
      )}
    >
      {shown ? <img src={shown} alt="" className="size-full object-cover" /> : null}
      <span
        className={cn(
          "absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs font-medium",
          shown && "bg-scrim text-on-media opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100",
        )}
      >
        <Camera className="size-5" />
        {label}
      </span>
      <input
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          if (file.size > MAX_IMAGE_BYTES) {
            toast.error("Please choose an image under 10 MB.");
            return;
          }
          setPreview(URL.createObjectURL(file));
          onPick(file);
        }}
      />
    </label>
  );
}

export function InterestChips({
  options,
  value,
  onChange,
  max = 5,
}: {
  options: readonly string[];
  value: string[];
  onChange: (next: string[]) => void;
  max?: number;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              if (selected) onChange(value.filter((item) => item !== option));
              else if (value.length < max) onChange([...value, option]);
            }}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              selected
                ? "border-transparent bg-brand-gradient text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
