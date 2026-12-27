import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  if (!db) return NextResponse.json({ error: "ระบบยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const body = await request.json().catch(() => null);
  const display_name = String(body?.display_name ?? "").trim();
  const roblox_username = String(body?.roblox_username ?? "").trim();
  if (display_name.length < 2 || display_name.length > 40) return NextResponse.json({ error: "ชื่อที่แสดงต้องมี 2–40 ตัวอักษร" }, { status: 400 });
  if (!/^[A-Za-z0-9_]{3,20}$/.test(roblox_username)) return NextResponse.json({ error: "ไอดี Roblox ต้องมี 3–20 ตัวอักษร (A-Z, 0-9 หรือ _)" }, { status: 400 });
  const exactUsernamePattern = roblox_username.replace(/[\\%_]/g, "\\$&");
  const { data: previousWinner, error: winnerCheckError } = await db.from("draws").select("id").ilike("roblox_username", exactUsernamePattern).limit(1).maybeSingle();
  if (winnerCheckError) return NextResponse.json({ error: "ตรวจสอบประวัติผู้เข้าร่วมไม่สำเร็จ" }, { status: 500 });
  if (previousWinner) return NextResponse.json({ error: "ไอดี Roblox นี้ถูกรางวัลไปแล้วในรอบนี้" }, { status: 409 });
  const { data: setting } = await db.from("giveaway_settings").select("is_open").eq("id", 1).maybeSingle();
  if (setting && !setting.is_open) return NextResponse.json({ error: "กิจกรรมปิดรับรายชื่อแล้ว" }, { status: 403 });
  const { error } = await db.from("entries").insert({ display_name, roblox_username });
  if (error?.code === "23505") return NextResponse.json({ error: "ไอดี Roblox นี้ลงชื่อแล้ว" }, { status: 409 });
  if (error) return NextResponse.json({ error: "บันทึกรายชื่อไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
