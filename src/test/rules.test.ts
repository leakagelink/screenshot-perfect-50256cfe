import { describe, expect, it } from "vitest";

import { extractHashtags, isOldEnough, isValidUsername } from "@/lib/rules";

describe("minimum age", () => {
  const today = new Date(2026, 11, 16);

  it("accepts someone who turned 13 today", () => {
    expect(isOldEnough("2013-12-16", 13, today)).toBe(true);
  });

  it("rejects someone who turns 13 tomorrow", () => {
    expect(isOldEnough("2013-12-17", 13, today)).toBe(false);
  });

  it("rejects an empty date", () => {
    expect(isOldEnough("", 13, today)).toBe(false);
  });
});

describe("usernames", () => {
  it("allows 3-24 letters, numbers, dots and underscores", () => {
    expect(isValidUsername("maya.moves_01")).toBe(true);
  });

  it("rejects short names and other characters", () => {
    expect(isValidUsername("ab")).toBe(false);
    expect(isValidUsername("maya moves")).toBe(false);
    expect(isValidUsername("maya-moves")).toBe(false);
  });
});

describe("hashtags", () => {
  it("picks unique lower-case tags out of a caption", () => {
    expect(extractHashtags("Night session #Dance #street #dance!")).toEqual(["dance", "street"]);
  });
});
