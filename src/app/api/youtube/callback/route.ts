import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { signYouTubeIdentity, youtubeOAuthConfigured } from "@/lib/youtube-auth";

type TokenResponse = { access_token?: string; error?: string };
type YouTubeChannelResponse = { items?: Array<{ id?: string; snippet?: { title?: string; thumbnails?: Record<string, { url?: string }> } }> };

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");
  const stateCookie = request.cookies.get("gacha_youtube_oauth_state")?.value ?? "";
  const [savedState, round, extra] = stateCookie.split(".");
  const redirectTo = new URL("/", request.url);
  if (round) redirectTo.searchParams.set("round", round);
  const fail = (message: string) => {
    redirectTo.searchParams.set("yt_error", message);
    const response = NextResponse.redirect(redirectTo);
    response.cookies.set("gacha_youtube_oauth_state", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/youtube", maxAge: 0 });
    return response;
  };
  if (errorParam) return fail("ยกเลิกการเชื่อมต่อ YouTube");
  if (!code || !state || !savedState || !round || extra || state !== savedState) return fail("ยืนยันการเข้าสู่ระบบไม่สำเร็จ");
  if (!youtubeOAuthConfigured() || !db) return fail("ระบบเชื่อมต่อ YouTube ยังตั้งค่าไม่ครบ");

  const { data: setting } = await db.from("giveaway_settings").select("round_token, is_open").eq("id", 1).maybeSingle();
  if (!setting || setting.round_token !== round || !setting.is_open) return fail("ลิงก์กิจกรรมรอบนี้หมดอายุแล้ว");
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/youtube/callback", request.url).toString();
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  const token = await tokenResponse.json() as TokenResponse;
  if (!tokenResponse.ok || !token.access_token) return fail("รับข้อมูลบัญชี YouTube ไม่สำเร็จ");

  const channelResponse = await fetch("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
    headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store",
  });
  const channels = await channelResponse.json() as YouTubeChannelResponse;
  const channel = channels.items?.[0];
  const channelId = channel?.id;
  const channelTitle = channel?.snippet?.title?.trim();
  const avatarUrl = channel?.snippet?.thumbnails?.medium?.url || channel?.snippet?.thumbnails?.default?.url || "";
  if (!channelId || !channelTitle) return fail("บัญชีนี้ไม่พบช่อง YouTube สำหรับยืนยันตัวตน");

  const response = NextResponse.redirect(redirectTo);
  response.cookies.set("gacha_youtube_identity", signYouTubeIdentity({
    channel_id: channelId,
    display_name: channelTitle.slice(0, 100),
    avatar_url: avatarUrl,
    round_token: round,
  }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24,
  });
  response.cookies.set("gacha_youtube_oauth_state", "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/youtube", maxAge: 0 });
  return response;
}
