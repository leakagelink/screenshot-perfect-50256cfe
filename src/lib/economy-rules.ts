// Client copies of money rules the database enforces (send_gift, request_withdrawal). Used only for display.

/** "₹1,299" or "₹49.50" from an amount in paise. */
export function formatInr(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

export function formatCoins(value: number): string {
  return new Intl.NumberFormat("en-IN").format(value);
}

/** Coins a creator earns from a gift: the configured share of its price, rounded down. */
export function giftCreatorEarning(coinPrice: number, sharePct: number): number {
  return Math.floor((coinPrice * sharePct) / 100);
}

/** Bonus coins are spent before purchased coins. */
export function splitGiftSpend(
  price: number,
  wallet: { coins: number; bonus_coins: number },
): { fromBonus: number; fromCoins: number } | null {
  if (wallet.coins + wallet.bonus_coins < price) return null;
  const fromBonus = Math.min(wallet.bonus_coins, price);
  return { fromBonus, fromCoins: price - fromBonus };
}

/** Money value of earned coins at the configured payout value per coin (in paise), rounded down. */
export function withdrawalValuePaise(coins: number, coinValuePaise: number): number {
  return Math.floor(coins * coinValuePaise);
}
