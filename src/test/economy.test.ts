import { describe, expect, it } from "vitest";

import { formatInr, giftCreatorEarning, splitGiftSpend, withdrawalValuePaise } from "@/lib/economy-rules";

describe("gift revenue share", () => {
  it("gives the creator the configured share, rounded down", () => {
    expect(giftCreatorEarning(5, 50)).toBe(2);
    expect(giftCreatorEarning(100, 50)).toBe(50);
    expect(giftCreatorEarning(1, 50)).toBe(0);
  });
});

describe("gift spending", () => {
  it("spends bonus coins before purchased coins", () => {
    expect(splitGiftSpend(50, { coins: 100, bonus_coins: 20 })).toEqual({ fromBonus: 20, fromCoins: 30 });
  });

  it("refuses when the total balance is too low", () => {
    expect(splitGiftSpend(50, { coins: 20, bonus_coins: 20 })).toBeNull();
  });
});

describe("withdrawal value", () => {
  it("converts earned coins at the payout value per coin", () => {
    expect(withdrawalValuePaise(1000, 50)).toBe(50000);
  });

  it("shows rupees from paise", () => {
    expect(formatInr(50000)).toBe("₹500");
    expect(formatInr(4950)).toBe("₹49.50");
  });
});
