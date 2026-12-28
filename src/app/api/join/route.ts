import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  if (!db) return NextResponse.json({ error: "ระบบยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const body = await request.json().catch(() => null);
  const display_name = String(body?.display_name ?? "").trim();
  const roblox_username = String(body?.roblox_username ?? "").trim();
  const youtube_display_name = String(body?.youtube_display_name ?? "").trim();
  const round_token = String(body?.round_token ?? "");
  if (display_name.length < 2 || display_name.length > 100) return NextResponse.json({ error: "ชื่อที่แสดงต้องมี 2–100 ตัวอักษร" }, { status: 400 });
  if (youtube_display_name.length > 100) return NextResponse.json({ error: "ชื่อช่อง YouTube ต้องไม่เกิน 100 ตัวอักษร" }, { status: 400 });
  if (!/^[A-Za-z0-9_]{3,20}$/.test(roblox_username)) return NextResponse.json({ error: "ชื่อผู้ใช้ Roblox ต้องมี 3–20 ตัวอักษร (A-Z, 0-9 หรือ _)" }, { status: 400 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(round_token)) {
    return NextResponse.json({ error: "ลิงก์กิจกรรมไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่จากแอดมิน" }, { status: 410 });
  }
  const exactUsernamePattern = roblox_username.replace(/[\\%_]/g, "\\$&");
  const { data: previousWinner, error: winnerCheckError } = await db.from("draws").select("id").ilike("roblox_username", exactUsernamePattern).limit(1).maybeSingle();
  if (winnerCheckError) return NextResponse.json({ error: "ตรวจสอบประวัติผู้เข้าร่วมไม่สำเร็จ" }, { status: 500 });
  if (previousWinner) return NextResponse.json({ error: "ชื่อผู้ใช้ Roblox นี้ถูกรางวัลไปแล้วในรอบนี้" }, { status: 409 });
  const { data: setting, error: settingError } = await db.from("giveaway_settings").select("is_open, round_token").eq("id", 1).maybeSingle();
  if (settingError || !setting) return NextResponse.json({ error: "โหลดข้อมูลกิจกรรมไม่สำเร็จ" }, { status: 500 });
  if (setting.round_token !== round_token) return NextResponse.json({ error: "ลิงก์กิจกรรมรอบเก่าหมดอายุ กรุณาขอลิงก์ใหม่จากแอดมิน" }, { status: 410 });
  if (!setting.is_open) return NextResponse.json({ error: "กิจกรรมปิดรับรายชื่อแล้ว" }, { status: 403 });

  const cookieStore = await cookies();
  const cookieValue = cookieStore.get("gacha_device_id")?.value;
  const deviceId = cookieValue && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cookieValue)
    ? cookieValue
    : randomUUID();
  const { error: deviceError } = await db.from("device_registrations").insert({ device_id: deviceId, round_token });
  if (deviceError?.code === "23505") return NextResponse.json({ error: "อุปกรณ์นี้ลงทะเบียนกิจกรรมรอบนี้ไปแล้ว" }, { status: 409 });
  if (deviceError) return NextResponse.json({ error: "บันทึกอุปกรณ์ไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });

  const { data: insertedEntry, error } = await db.from("entries").insert({
    display_name,
    roblox_username,
    youtube_display_name: youtube_display_name || null,
  }).select("id").single();
  if (error) {
    await db.from("device_registrations").delete().eq("device_id", deviceId).eq("round_token", round_token);
    if (error.code === "23505") return NextResponse.json({ error: "ชื่อผู้ใช้ Roblox นี้ลงชื่อแล้ว" }, { status: 409 });
    return NextResponse.json({ error: "บันทึกรายชื่อไม่สำเร็จ" }, { status: 500 });
  }
  const { error: linkError } = await db.from("device_registrations").update({ entry_id: insertedEntry.id }).eq("device_id", deviceId).eq("round_token", round_token);
  if (linkError) {
    await db.from("entries").delete().eq("id", insertedEntry.id);
    await db.from("device_registrations").delete().eq("device_id", deviceId).eq("round_token", round_token);
    return NextResponse.json({ error: "เชื่อมอุปกรณ์กับรายชื่อไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
  const { data: latestSetting } = await db.from("giveaway_settings").select("round_token, is_open").eq("id", 1).maybeSingle();
  if (!latestSetting || latestSetting.round_token !== round_token || !latestSetting.is_open) {
    await db.from("entries").delete().eq("id", insertedEntry.id);
    await db.from("device_registrations").delete().eq("device_id", deviceId).eq("round_token", round_token);
    return NextResponse.json({ error: "กิจกรรมเปลี่ยนรอบระหว่างลงทะเบียน กรุณาใช้ลิงก์รอบล่าสุด" }, { status: 409 });
  }

  const { data: orderedEntries, error: orderError } = await db.from("entries").select("id").order("created_at", { ascending: true }).order("id", { ascending: true });
  if (orderError || !orderedEntries) {
    await db.from("entries").delete().eq("id", insertedEntry.id);
    await db.from("device_registrations").delete().eq("device_id", deviceId).eq("round_token", round_token);
    return NextResponse.json({ error: "คำนวณลำดับผู้เข้าร่วมไม่สำเร็จ กรุณาลองใหม่" }, { status: 500 });
  }
  const registrationNumber = orderedEntries.findIndex(entry => entry.id === insertedEntry.id) + 1;
  if (registrationNumber < 1) {
    await db.from("entries").delete().eq("id", insertedEntry.id);
    await db.from("device_registrations").delete().eq("device_id", deviceId).eq("round_token", round_token);
    return NextResponse.json({ error: "ไม่พบลำดับผู้เข้าร่วม กรุณาลองใหม่" }, { status: 500 });
  }

  const response = NextResponse.json({ ok: true, registration_number: registrationNumber });
  response.cookies.set("gacha_device_id", deviceId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}
