import { NextResponse } from "next/server";
import { adminConfigReady, startAdminSession, validPassword } from "@/lib/admin";

export async function POST(request: Request) {
  if (!adminConfigReady()) return NextResponse.json({ error: "ยังไม่ได้ตั้งค่ารหัสผ่านแอดมินหรือ session secret" }, { status: 503 });
  const { password } = await request.json().catch(() => ({}));
  if (!validPassword(String(password ?? ""))) return NextResponse.json({ error: "รหัสผ่านไม่ถูกต้อง" }, { status: 401 });
  await startAdminSession();
  return NextResponse.json({ ok: true });
}
