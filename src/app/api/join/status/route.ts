import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!db) return NextResponse.json({ error: "ระบบยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const roundToken = new URL(request.url).searchParams.get("round") ?? "";
  if (!uuidPattern.test(roundToken)) return NextResponse.json({ error: "ลิงก์กิจกรรมไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่จากแอดมิน" }, { status: 410 });

  const { data: setting, error: settingError } = await db.from("giveaway_settings").select("is_open, round_token").eq("id", 1).maybeSingle();
  if (settingError || !setting) return NextResponse.json({ error: "โหลดข้อมูลกิจกรรมไม่สำเร็จ" }, { status: 500 });
  if (setting.round_token !== roundToken) return NextResponse.json({ error: "ลิงก์กิจกรรมรอบเก่าหมดอายุ กรุณาขอลิงก์ใหม่จากแอดมิน" }, { status: 410 });
  if (!setting.is_open) return NextResponse.json({ error: "รอบนี้ปิดรับรายชื่อแล้ว" }, { status: 403 });

  const cookieStore = await cookies();
  const existingId = cookieStore.get("gacha_device_id")?.value;
  const deviceId = existingId && uuidPattern.test(existingId) ? existingId : randomUUID();
  const { data: registration, error } = await db.from("device_registrations").select("device_id").eq("round_token", roundToken).eq("device_id", deviceId).maybeSingle();
  if (error) return NextResponse.json({ error: "ตรวจสอบสถานะอุปกรณ์ไม่สำเร็จ" }, { status: 500 });

  const response = NextResponse.json({ registered: Boolean(registration) });
  response.cookies.set("gacha_device_id", deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
