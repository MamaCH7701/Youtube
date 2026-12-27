import { createHmac, timingSafeEqual } from "node:crypto";

export type YouTubeIdentity = {
  channel_id: string;
  display_name: string;
  avatar_url: string;
  round_token: string;
  expires_at: number;
};

function signature(payload: string) {
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  if (!secret) throw new Error("YouTube OAuth is not configured");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function signYouTubeIdentity(identity: Omit<YouTubeIdentity, "expires_at">) {
  const payload = Buffer.from(JSON.stringify({ ...identity, expires_at: Date.now() + 1000 * 60 * 60 * 24 })).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function readYouTubeIdentity(token?: string): YouTubeIdentity | null {
  if (!token || !process.env.GOOGLE_CLIENT_SECRET) return null;
  const [payload, signed, extra] = token.split(".");
  if (!payload || !signed || extra) return null;
  try {
    const expected = Buffer.from(signature(payload));
    const received = Buffer.from(signed);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const identity = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as YouTubeIdentity;
    if (typeof identity.channel_id !== "string" || typeof identity.display_name !== "string" || typeof identity.avatar_url !== "string") return null;
    if (typeof identity.round_token !== "string" || !Number.isFinite(identity.expires_at) || identity.expires_at < Date.now()) return null;
    return identity;
  } catch { return null; }
}

export function youtubeOAuthConfigured() {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
