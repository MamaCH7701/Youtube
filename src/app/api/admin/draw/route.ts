import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function POST() {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบแอดมิน" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const { data, error } = await db.rpc("draw_winner");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "ยังไม่มีรายชื่อให้สุ่ม" }, { status: 400 });
  return NextResponse.json({ winner: data });
}
