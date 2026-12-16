import { supabase } from "@/integrations/supabase/client";

// Uploaded files live in a private bucket. Rows store "storage:media/<path>" and
// signMedia() swaps those for short-lived links just before data reaches the screen.
const PREFIX = "storage:media/";
const LINK_SECONDS = 3600;
const cache = new Map<string, { url: string; expires: number }>();

function collect(value: unknown, into: Set<string>): void {
  if (typeof value === "string") {
    if (value.startsWith(PREFIX)) into.add(value.slice(PREFIX.length));
  } else if (Array.isArray(value)) {
    for (const item of value) collect(item, into);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collect(item, into);
  }
}

function swap(value: unknown): unknown {
  if (typeof value === "string") {
    return value.startsWith(PREFIX) ? (cache.get(value.slice(PREFIX.length))?.url ?? "") : value;
  }
  if (Array.isArray(value)) return value.map(swap);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, swap(item)]));
  }
  return value;
}

export async function signMedia<T>(data: T): Promise<T> {
  const paths = new Set<string>();
  collect(data, paths);
  const now = Date.now();
  const missing = [...paths].filter((path) => (cache.get(path)?.expires ?? 0) < now);
  if (missing.length > 0) {
    const { data: signed } = await supabase.storage.from("media").createSignedUrls(missing, LINK_SECONDS);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) {
        cache.set(item.path, { url: item.signedUrl, expires: now + (LINK_SECONDS - 600) * 1000 });
      }
    }
  }
  return swap(data) as T;
}

export async function uploadMedia(
  file: Blob,
  userId: string,
  folder: "videos" | "thumbnails" | "images" | "avatars" | "covers",
  extension: string,
): Promise<string> {
  const path = `${userId}/${folder}/${crypto.randomUUID()}.${extension.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin"}`;
  const { error } = await supabase.storage.from("media").upload(path, file, {
    contentType: file.type || "application/octet-stream",
    cacheControl: "3600",
  });
  if (error) throw new Error(error.message);
  return `${PREFIX}${path}`;
}

export function fileExtension(file: File): string {
  const fromName = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  return fromName ?? file.type.split("/")[1] ?? "bin";
}
