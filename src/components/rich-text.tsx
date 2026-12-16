import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

/** Caption or post text with its #hashtags turned into links. */
export function RichText({ text, className, linkClassName }: { text: string; className?: string; linkClassName?: string }) {
  const parts = text.split(/(#[a-zA-Z0-9_]{1,50})/g);
  return (
    <p className={cn("whitespace-pre-wrap break-words", className)}>
      {parts.map((part, index) =>
        part.startsWith("#") && part.length > 1 ? (
          <Link
            key={index}
            to="/tag/$tag"
            params={{ tag: part.slice(1).toLowerCase() }}
            className={cn("font-semibold text-primary hover:underline", linkClassName)}
          >
            {part}
          </Link>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  );
}
