import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export async function GET() {
  if (!db) return NextResponse.json({ configured: false, title: "กิจกรรมแจกของในไลฟ์", count: 0, winner: null });
  const [{ data: setting }, { count }, { data: winner }] = await Promise.all([
    db.from("giveaway_settings").select("title, is_open").eq("id", 1).maybeSingle(),
    db.from("entries").select("id", { count: "exact", head: true }),
    db.from("draws").select("display_name, roblox_username, youtube_channel_id, youtube_display_name, youtube_avatar_url, created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return NextResponse.json({ configured: true, title: setting?.title ?? "กิจกรรมแจกของในไลฟ์", is_open: setting?.is_open ?? true, count: count ?? 0, winner: winner ?? null });
}
