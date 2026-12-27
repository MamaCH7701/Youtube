import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { readYouTubeIdentity, youtubeOAuthConfigured } from "@/lib/youtube-auth";

export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  const round = new URL(request.url).searchParams.get("round") ?? "";
  const identity = readYouTubeIdentity(request.cookies.get("gacha_youtube_identity")?.value);
  if (!youtubeOAuthConfigured()) return NextResponse.json({ configured: false, connected: false });
  if (!identity || identity.round_token !== round || !db) return NextResponse.json({ configured: true, connected: false });
  const { data: setting } = await db.from("giveaway_settings").select("round_token, is_open").eq("id", 1).maybeSingle();
  if (!setting || setting.round_token !== round || !setting.is_open) return NextResponse.json({ configured: true, connected: false });
  return NextResponse.json({
    configured: true,
    connected: true,
    profile: { channel_id: identity.channel_id, display_name: identity.display_name, avatar_url: identity.avatar_url },
  });
}
