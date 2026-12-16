// Client-side copies of rules the database also enforces (complete_onboarding, hashtag triggers).

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,24}$/;

export function isValidUsername(value: string): boolean {
  return USERNAME_PATTERN.test(value.trim().toLowerCase());
}

/** True when someone born on `dateOfBirth` (YYYY-MM-DD) is at least `minAge` years old on `today`. */
export function isOldEnough(dateOfBirth: string, minAge: number, today: Date = new Date()): boolean {
  const parts = dateOfBirth.split("-").map(Number);
  const year = parts[0];
  const month = parts[1];
  const day = parts[2];
  if (!year || !month || !day) return false;
  const cutoff = new Date(today.getFullYear() - minAge, today.getMonth(), today.getDate());
  const born = new Date(year, month - 1, day);
  if (Number.isNaN(born.getTime())) return false;
  return born.getTime() <= cutoff.getTime();
}

/** Unique lower-case hashtags in a caption, without the # sign. */
export function extractHashtags(text: string): string[] {
  const found = text.toLowerCase().match(/#([a-z0-9_]{1,50})/g) ?? [];
  return [...new Set(found.map((tag) => tag.slice(1)))];
}

export function formatCount(value: number): string {
  if (value < 1000) return String(value);
  if (value < 1_000_000) return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0).replace(/\.0$/, "")}K`;
  return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

export function timeAgo(iso: string, now: Date = new Date()): string {
  const seconds = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  if (days < 365) return `${Math.floor(days / 7)}w`;
  return `${Math.floor(days / 365)}y`;
}

export const INTERESTS = [
  "Dance",
  "Music",
  "Comedy",
  "Food",
  "Travel",
  "Fashion",
  "Fitness",
  "Gaming",
  "Tech",
  "Art",
  "Beauty",
  "Education",
] as const;

export const REPORT_REASONS = [
  "Spam or misleading",
  "Harassment or bullying",
  "Hate or violence",
  "Nudity or sexual content",
  "Dangerous or illegal activity",
  "Something else",
] as const;

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_POST_IMAGES = 6;
