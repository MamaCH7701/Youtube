import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบแอดมิน" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const [{ data: entries, error }, { data: setting }] = await Promise.all([
    db.from("entries").select("id, display_name, roblox_username, youtube_display_name, created_at").order("created_at", { ascending: true }).order("id", { ascending: true }),
    db.from("giveaway_settings").select("title, is_open, round_token").eq("id", 1).single(),
  ]);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ entries: entries ?? [], setting });
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบแอดมิน" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const { title, is_open } = await request.json().catch(() => ({}));
  const { error } = await db.from("giveaway_settings").upsert({ id: 1, title: String(title || "กิจกรรมแจกของในไลฟ์").slice(0, 100), is_open: Boolean(is_open) });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
