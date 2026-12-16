import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { Coins } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { giftsQuery, sendGift, walletQuery, type Gift } from "@/lib/economy";
import { formatCoins } from "@/lib/economy-rules";
import { cn } from "@/lib/utils";

/** Gift store for one creator, optionally tied to the video being watched. */
export function GiftSheet({
  open,
  onOpenChange,
  creatorId,
  creatorName,
  videoId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  creatorId: string;
  creatorName: string;
  videoId: string | null;
}) {
  const queryClient = useQueryClient();
  const gifts = useQuery({ ...giftsQuery, enabled: open });
  const wallet = useQuery({ ...walletQuery, enabled: open });
  const [selected, setSelected] = useState<Gift | null>(null);
  const [burst, setBurst] = useState<{ id: number; emoji: string } | null>(null);
  const balance = (wallet.data?.coins ?? 0) + (wallet.data?.bonus_coins ?? 0);

  const send = useMutation({
    mutationFn: (gift: Gift) =>
      sendGift({ giftId: gift.id, creatorId, videoId, key: crypto.randomUUID() }),
    onSuccess: (_result, gift) => {
      setBurst({ id: Date.now(), emoji: gift.emoji });
      toast.success(`You sent ${creatorName} a ${gift.name}`);
      void queryClient.invalidateQueries({ queryKey: ["wallet"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const short = selected ? selected.coin_price > balance : false;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-3xl">
        <SheetHeader>
          <SheetTitle>Send a gift to {creatorName}</SheetTitle>
          <SheetDescription className="flex items-center gap-1.5">
            <Coins className="size-4 text-primary" /> Your balance: {formatCoins(balance)} coins
          </SheetDescription>
        </SheetHeader>

        <div className="relative px-4 pb-4">
          <AnimatePresence>
            {burst ? (
              <motion.span
                key={burst.id}
                initial={{ opacity: 0, scale: 0.4, y: 40 }}
                animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.6, 1.4, 1.8], y: [40, -10, -30, -80] }}
                transition={{ duration: 1.4, ease: "easeOut" }}
                onAnimationComplete={() => setBurst(null)}
                className="pointer-events-none absolute inset-x-0 top-10 z-10 text-center text-7xl"
                aria-hidden="true"
              >
                {burst.emoji}
              </motion.span>
            ) : null}
          </AnimatePresence>

          {gifts.isPending ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Loading gifts…</p>
          ) : (
            <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Gifts">
              {(gifts.data ?? []).map((gift) => (
                <button
                  key={gift.id}
                  type="button"
                  role="radio"
                  aria-checked={selected?.id === gift.id}
                  aria-label={`${gift.name}, ${gift.coin_price} coins`}
                  onClick={() => setSelected(gift)}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-border p-3 transition-colors hover:bg-accent",
                    selected?.id === gift.id && "border-primary bg-accent",
                  )}
                >
                  <span className={cn("text-3xl", gift.is_animated && "animate-pulse")} aria-hidden="true">
                    {gift.emoji}
                  </span>
                  <span className="w-full truncate text-xs font-medium">{gift.name}</span>
                  <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                    <Coins className="size-3" /> {formatCoins(gift.coin_price)}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid gap-2">
            {short ? (
              <p className="text-center text-sm text-muted-foreground">
                You need {formatCoins((selected?.coin_price ?? 0) - balance)} more coins for this gift.
              </p>
            ) : null}
            {short ? (
              <Button asChild variant="secondary">
                <Link to="/wallet" onClick={() => onOpenChange(false)}>
                  Get coins
                </Link>
              </Button>
            ) : (
              <Button
                className="bg-brand-gradient"
                disabled={!selected || send.isPending}
                onClick={() => selected && send.mutate(selected)}
              >
                {selected ? `Send ${selected.name} · ${formatCoins(selected.coin_price)} coins` : "Choose a gift"}
              </Button>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
