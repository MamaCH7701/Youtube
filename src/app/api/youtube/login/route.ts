import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { youtubeOAuthConfigured } from "@/lib/youtube-auth";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const round = url.searchParams.get("round") ?? "";
  if (!uuidPattern.test(round)) return NextResponse.json({ error: "ลิงก์กิจกรรมไม่ถูกต้อง" }, { status: 410 });
  if (!youtubeOAuthConfigured()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่า Google OAuth" }, { status: 503 });
  if (!db) return NextResponse.json({ error: "ระบบยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const { data: setting } = await db.from("giveaway_settings").select("round_token, is_open").eq("id", 1).maybeSingle();
  if (!setting || setting.round_token !== round) return NextResponse.json({ error: "ลิงก์กิจกรรมรอบเก่าหมดอายุ" }, { status: 410 });
  if (!setting.is_open) return NextResponse.json({ error: "กิจกรรมปิดรับรายชื่อแล้ว" }, { status: 403 });

  const state = randomBytes(24).toString("base64url");
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || new URL("/api/youtube/callback", request.url).toString();
  const google = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  google.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  google.searchParams.set("redirect_uri", redirectUri);
  google.searchParams.set("response_type", "code");
  google.searchParams.set("scope", "openid email profile https://www.googleapis.com/auth/youtube.readonly");
  google.searchParams.set("state", state);
  google.searchParams.set("access_type", "online");
  google.searchParams.set("include_granted_scopes", "true");
  google.searchParams.set("prompt", "select_account consent");
  const response = NextResponse.redirect(google);
  response.cookies.set("gacha_youtube_oauth_state", `${state}.${round}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/youtube", maxAge: 600,
  });
  return response;
}
