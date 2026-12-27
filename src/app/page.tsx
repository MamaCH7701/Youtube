"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Status = { title: string; is_open?: boolean; count: number };
export default function JoinPage() {
  const [status, setStatus] = useState<Status>({ title: "กิจกรรมแจกของในไลฟ์", count: 0 });
  const [displayName, setDisplayName] = useState("");
  const [roblox, setRoblox] = useState("");
  const [checks, setChecks] = useState([false, false, false]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { fetch("/api/stream").then(r => r.json()).then(s => setStatus(s)).catch(() => {}); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setMessage(""); setBusy(true);
    try {
      const r = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ display_name: displayName, roblox_username: roblox, follow: checks[0], like: checks[1], live: checks[2] }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "ลงชื่อไม่สำเร็จ");
      setMessage("ลงชื่อสำเร็จ! ขอให้โชคดีนะ 🎉"); setDisplayName(""); setRoblox(""); setChecks([false, false, false]);
      setStatus({ ...status, count: status.count + 1 });
    } catch (err) { setMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด"); }
    finally { setBusy(false); }
  }
  const labels = ["ติดตามช่องแล้ว", "กดไลก์ไลฟ์แล้ว", "กำลังรับชมไลฟ์สดอยู่"];
  return <main className="join-page">
    <nav className="topbar"><Link className="brand" href="/">✦ GACHA LIVE</Link><Link className="admin-link" href="/admin">หน้าแอดมิน ↗</Link></nav>
    <section className="join-hero"><div className="eyebrow"><span className="live-dot"/> LIVE GIVEAWAY</div><h1>{status.title}</h1><p>กรอกข้อมูลให้ครบ แล้วไปรอลุ้นลูกบอลกาชากันเลย</p><div className="participant-count">👥 <b>{status.count}</b> คนร่วมกิจกรรม</div></section>
    <form className="join-card" onSubmit={submit}>
      <div className="form-title"><span>🎟️</span><div><h2>ลงชื่อร่วมสนุก</h2><p>ใช้ชื่อและไอดี Roblox ของคุณ</p></div></div>
      <label>ชื่อที่แสดง<input required minLength={2} maxLength={40} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="เช่น Mali Star" /></label>
      <label>ไอดี Roblox<input required minLength={3} maxLength={20} value={roblox} onChange={e => setRoblox(e.target.value)} placeholder="เช่น Mali_Star" autoCapitalize="none" /></label>
      <div className="check-title">ยืนยันเงื่อนไขก่อนเข้าร่วม</div>
      <div className="checks">{labels.map((label, i) => <label className={`check-row ${checks[i] ? "checked" : ""}`} key={label}><input type="checkbox" checked={checks[i]} onChange={e => setChecks(checks.map((v, j) => j === i ? e.target.checked : v))}/><span className="checkmark">✓</span>{label}</label>)}</div>
      <p className="honor-note">การยืนยันเงื่อนไขเป็นการรับรองด้วยตนเอง</p>
      <button className="primary-button" disabled={busy || status.is_open === false}>{busy ? "กำลังบันทึก…" : status.is_open === false ? "ปิดรับรายชื่อแล้ว" : "🎁  เข้าร่วมกิจกรรม"}</button>
      {message && <p className={`notice ${message.includes("สำเร็จ") ? "success" : "error"}`}>{message}</p>}
      <p className="form-foot">รายชื่อจะถูกนำออกจากระบบหลังการสุ่ม</p>
    </form>
    <footer>โชคดีนะ แล้วเจอกันตอนประกาศผล ✨</footer>
  </main>;
}
