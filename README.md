# Gacha Live Giveaway

เว็บกิจกรรมแจกของในไลฟ์ มีหน้าร่วมกิจกรรม (`/`), หน้าแอดมิน (`/admin`) และหน้า overlay สำหรับ OBS (`/stream`). ใช้ Next.js บน Vercel และ Supabase Postgres

## ตั้งค่าและรันในเครื่อง

1. ติดตั้ง Node.js 20.9 ขึ้นไป แล้วรัน `npm install` และ `npm run dev`.
2. สร้าง Supabase project แล้วเปิด SQL Editor รันไฟล์ `supabase/schema.sql`.
3. คัดลอก `.env.example` เป็น `.env.local` แล้วกำหนด `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` และ `ADMIN_PASSWORD` (รหัสยาว). `ADMIN_SESSION_SECRET` เป็นตัวเลือก; ถ้าไม่กำหนด ระบบใช้ Supabase service key สำหรับเซ็น admin session. เก็บ service role key ไว้ฝั่งเซิร์ฟเวอร์เท่านั้น.
4. เปิด `http://localhost:3000/admin` เพื่อล็อกอิน แล้วคัดลอกลิงก์รอบปัจจุบันให้ผู้เข้าร่วม. ใช้ `/stream` เป็น Browser Source ใน OBS.

## Deploy บน Vercel

Import repository นี้ใน Vercel, เพิ่ม environment variables ชุดเดียวกับ `.env.local` ใน Project Settings และ Deploy. อย่า commit `.env.local` หรือ service role key. Supabase รับรองข้อมูลไว้ด้วย Postgres และ RLS; route handlers ใช้ service role เฉพาะฝั่งเซิร์ฟเวอร์.

## การเข้าร่วมกิจกรรม

ผู้เข้าร่วมกรอกชื่อที่แสดงและไอดี Roblox โดยไม่ต้องเข้าสู่ระบบ YouTube. ระบบใช้คุกกี้ HttpOnly และตาราง `device_registrations` เพื่อจำกัดหนึ่งการลงทะเบียนต่อเบราว์เซอร์ในแต่ละรอบ. แอดมินกดเริ่มกิจกรรมใหม่เพื่อเปลี่ยนลิงก์และปลดล็อกการลงทะเบียนรอบใหม่.
