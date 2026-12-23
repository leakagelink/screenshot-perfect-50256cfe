// Server-only LiveKit access: signs short-lived room tokens and asks LiveKit who is in a room.
// Uses Web Crypto and fetch so it runs on the hosting runtime without the Node SDK.

export type LiveKitConfig = { wsUrl: string; httpUrl: string; apiKey: string; apiSecret: string };

export function livekitConfig(): LiveKitConfig | null {
  const url = process.env["LIVEKIT_URL"]?.trim();
  const apiKey = process.env["LIVEKIT_API_KEY"]?.trim();
  const apiSecret = process.env["LIVEKIT_API_SECRET"]?.trim();
  if (!url || !apiKey || !apiSecret) return null;
  const host = url.replace(/^(wss?|https?):\/\//, "").replace(/\/+$/, "");
  return { wsUrl: `wss://${host}`, httpUrl: `https://${host}`, apiKey, apiSecret };
}

function base64Url(input: string | ArrayBuffer): string {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

type VideoGrant = {
  room?: string;
  roomJoin?: boolean;
  roomAdmin?: boolean;
  roomCreate?: boolean;
  canPublish?: boolean;
  canSubscribe?: boolean;
  canPublishData?: boolean;
  canPublishSources?: string[];
};

export async function signLiveKitToken(
  config: Pick<LiveKitConfig, "apiKey" | "apiSecret">,
  input: { identity: string; name?: string; ttlSeconds: number; video: VideoGrant; now?: number },
): Promise<string> {
  const now = Math.floor((input.now ?? Date.now()) / 1000);
  const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: config.apiKey,
      sub: input.identity,
      nbf: now - 10,
      exp: now + input.ttlSeconds,
      ...(input.name ? { name: input.name } : {}),
      video: input.video,
    }),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(config.apiSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${payload}`));
  return `${header}.${payload}.${base64Url(signature)}`;
}

/** A token that lets one person join one call room. Audio calls may only publish a microphone. */
export function participantToken(
  config: LiveKitConfig,
  input: { room: string; identity: string; name: string; kind: "audio" | "video" },
): Promise<string> {
  return signLiveKitToken(config, {
    identity: input.identity,
    name: input.name,
    ttlSeconds: 120,
    video: {
      room: input.room,
      roomJoin: true,
      canPublish: true,
      canSubscribe: true,
      canPublishData: false,
      canPublishSources: input.kind === "audio" ? ["microphone"] : ["microphone", "camera"],
    },
  });
}

async function roomService(config: LiveKitConfig, method: string, room: string, grant: VideoGrant): Promise<Response> {
  const token = await signLiveKitToken(config, { identity: "server", ttlSeconds: 60, video: grant });
  return fetch(`${config.httpUrl}/twirp/livekit.RoomService/${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ room }),
  });
}

/** Identities currently in the room, or null when LiveKit could not be asked. */
export async function roomIdentities(config: LiveKitConfig, room: string): Promise<string[] | null> {
  try {
    const response = await roomService(config, "ListParticipants", room, { room, roomAdmin: true });
    if (response.status === 404) return [];
    if (!response.ok) {
      console.error(`LiveKit ListParticipants failed [${response.status}]: ${await response.text()}`);
      return null;
    }
    const body = (await response.json()) as { participants?: { identity?: string }[] };
    return (body.participants ?? []).map((p) => p.identity ?? "").filter(Boolean);
  } catch (error) {
    console.error("LiveKit ListParticipants failed", error);
    return null;
  }
}

/** Closes the room so nobody can keep talking after the call is over. */
export async function closeRoom(config: LiveKitConfig, room: string): Promise<void> {
  try {
    const response = await roomService(config, "DeleteRoom", room, { room, roomCreate: true });
    if (!response.ok && response.status !== 404) {
      console.error(`LiveKit DeleteRoom failed [${response.status}]: ${await response.text()}`);
    }
  } catch (error) {
    console.error("LiveKit DeleteRoom failed", error);
  }
}
