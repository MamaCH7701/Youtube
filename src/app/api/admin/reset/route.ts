import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบแอดมิน" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const { error: drawError } = await db.from("draws").delete().not("id", "is", null);
  if (drawError) return NextResponse.json({ error: "ล้างผลสุ่มเก่าไม่สำเร็จ" }, { status: 500 });
  const { error: entryError } = await db.from("entries").delete().not("id", "is", null);
  if (entryError) return NextResponse.json({ error: "ล้างรายชื่อไม่สำเร็จ" }, { status: 500 });
  const { error: settingError } = await db.from("giveaway_settings").update({ is_open: true }).eq("id", 1);
  if (settingError) return NextResponse.json({ error: "เปิดรับรายชื่อรอบใหม่ไม่สำเร็จ" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
