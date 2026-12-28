import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "กรุณาเข้าสู่ระบบแอดมิน" }, { status: 401 });
  if (!db) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  const { id } = await params;
  const { data, error } = await db.rpc("delete_entry_and_unlock", { p_entry_id: id });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "ไม่พบรายชื่อนี้แล้ว" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
