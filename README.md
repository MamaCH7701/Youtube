# Gacha Live Giveaway

เว็บกิจกรรมแจกของในไลฟ์ มีหน้าร่วมกิจกรรม (`/`), หน้าแอดมิน (`/admin`) และหน้า overlay สำหรับ OBS (`/stream`). ใช้ Next.js บน Vercel และ Supabase Postgres

## ตั้งค่าและรันในเครื่อง

1. ติดตั้ง Node.js 20.9 ขึ้นไป แล้วรัน `npm install` และ `npm run dev`.
2. สร้าง Supabase project แล้วเปิด SQL Editor รันไฟล์ `supabase/schema.sql`.
3. คัดลอก `.env.example` เป็น `.env.local` แล้วกำหนด `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` และ `ADMIN_PASSWORD` (รหัสยาว). `ADMIN_SESSION_SECRET` เป็นตัวเลือก; ถ้าไม่กำหนด ระบบใช้ Supabase service key สำหรับเซ็น admin session. เก็บ service role key ไว้ฝั่งเซิร์ฟเวอร์เท่านั้น.
4. สร้าง OAuth client ใน Google Cloud, เปิด YouTube Data API v3, เพิ่ม `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` และ `GOOGLE_REDIRECT_URI` โดยใช้ callback `http://localhost:3000/api/youtube/callback` ในเครื่อง.
5. เปิด `http://localhost:3000/admin` เพื่อล็อกอิน แล้วคัดลอกลิงก์รอบปัจจุบันให้ผู้เข้าร่วม. ผู้เข้าร่วมต้องล็อกอิน YouTube ก่อนส่งรายชื่อ. ใช้ `/stream` เป็น Browser Source ใน OBS.

## Deploy บน Vercel

Import repository นี้ใน Vercel, เพิ่ม environment variables ชุดเดียวกับ `.env.local` ใน Project Settings และ Deploy. ตั้ง `GOOGLE_REDIRECT_URI` เป็น `https://<โดเมนจริง>/api/youtube/callback` และเพิ่ม URL เดียวกันใน Google Cloud OAuth client. อย่า commit `.env.local` หรือ service role key. Supabase รับรองข้อมูลไว้ด้วย Postgres และ RLS; route handlers ใช้ service role เฉพาะฝั่งเซิร์ฟเวอร์.

## การเข้าร่วมกิจกรรม

ผู้เข้าร่วมเข้าสู่ระบบ YouTube ก่อน ระบบใช้ชื่อช่อง รูปโปรไฟล์ และ Channel ID จาก YouTube เพื่อยืนยันบัญชีและจำกัดหนึ่งบัญชีต่อหนึ่งสิทธิ์ในแต่ละรอบ จากนั้นผู้เข้าร่วมกรอกไอดี Roblox. การเข้าสู่ระบบไม่ตรวจว่ากำลังรับชม กดติดตาม หรือกดไลก์ไลฟ์.
