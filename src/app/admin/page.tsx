"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Entry = { id: string; display_name: string; roblox_username: string; youtube_display_name?: string | null; created_at: string };
type SimilarPair = { left: Entry; right: Entry; matches: string[] };

const confusables: Record<string, string> = {
  "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "х": "x", "у": "y", "і": "i", "ј": "j", "к": "k", "м": "m", "т": "t", "в": "b", "н": "h", "ѕ": "s",
  "0": "o", "1": "i", "3": "e", "5": "s", "7": "t",
};

function normalizedIdentifier(value: string) {
  return Array.from(value.normalize("NFKC").toLowerCase())
    .map(character => confusables[character] ?? character)
    .join("")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function editDistance(a: string, b: string) {
  const left = Array.from(a); const right = Array.from(b);
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i++) {
    const current = [i];
    for (let j = 1; j <= right.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1));
    }
    previous = current;
  }
  return previous[right.length];
}

function findSimilarPairs(entries: Entry[]): SimilarPair[] {
  const fields: Array<[keyof Pick<Entry, "display_name" | "roblox_username" | "youtube_display_name">, string]> = [
    ["display_name", "ชื่อที่แสดง"], ["roblox_username", "ชื่อ Roblox"], ["youtube_display_name", "ชื่อช่อง YouTube"],
  ];
  const pairs: SimilarPair[] = [];
  for (let i = 0; i < entries.length; i++) for (let j = i + 1; j < entries.length; j++) {
    const matches: string[] = [];
    for (const [leftKey, leftLabel] of fields) for (const [rightKey, rightLabel] of fields) {
      const leftValue = String(entries[i][leftKey] ?? "").trim();
      const rightValue = String(entries[j][rightKey] ?? "").trim();
      if (!leftValue || !rightValue) continue;
      const left = normalizedIdentifier(leftValue); const right = normalizedIdentifier(rightValue);
      if (!left || !right) continue;
      const score = 1 - editDistance(left, right) / Math.max(left.length, right.length);
      if (score >= 0.78 && (Math.min(left.length, right.length) >= 4 || left === right)) {
        const match = `${leftLabel}: ${leftValue} ↔ ${rightLabel}: ${rightValue}`;
        if (!matches.includes(match)) matches.push(match);
      }
    }
    if (matches.length) pairs.push({ left: entries[i], right: entries[j], matches });
  }
  return pairs;
}

export default function AdminPage() {
  const [logged, setLogged] = useState(false); const [password, setPassword] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]); const [title, setTitle] = useState("กิจกรรมแจกของในไลฟ์");
  const [origin, setOrigin] = useState("");
  const [roundToken, setRoundToken] = useState("");
  const [open, setOpen] = useState(true); const [message, setMessage] = useState(""); const [winner, setWinner] = useState<Entry | null>(null); const [resetting, setResetting] = useState(false);
  const similarPairs = useMemo(() => findSimilarPairs(entries), [entries]);
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/entries", { cache: "no-store" });
    if (r.ok) { const d = await r.json(); setEntries(d.entries); setTitle(d.setting?.title || "กิจกรรมแจกของในไลฟ์"); setOpen(d.setting?.is_open ?? true); setRoundToken(d.setting?.round_token || ""); setLogged(true); return true; }
    setLogged(false); return false;
  }, []);
  const refreshEntries = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/entries", { cache: "no-store" });
      if (r.ok) { const d = await r.json(); setEntries(d.entries); }
    } catch {}
  }, []);
  useEffect(() => { setOrigin(window.location.origin); void load(); }, [load]);
  useEffect(() => {
    if (!logged) return;
    const id = window.setInterval(() => void refreshEntries(), 2000);
    return () => window.clearInterval(id);
  }, [logged, refreshEntries]);
  async function login(e: FormEvent) { e.preventDefault(); setMessage(""); const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) }); const data = await r.json().catch(() => ({})); if (r.ok) { setPassword(""); await load(); } else setMessage(data.error || "เข้าสู่ระบบไม่สำเร็จ"); }
  async function save() { const r = await fetch("/api/admin/entries", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, is_open: open }) }); setMessage(r.ok ? "บันทึกการตั้งค่าแล้ว" : "บันทึกไม่สำเร็จ"); }
  async function draw() { setWinner(null); setMessage(""); const r = await fetch("/api/admin/draw", { method: "POST" }); const d = await r.json(); if (!r.ok) setMessage(d.error); else { setWinner(d.winner); await load(); } }
  async function resetGiveaway() {
    if (!window.confirm("เริ่มกิจกรรมใหม่? รายชื่อทั้งหมดและผลสุ่มเก่าจะถูกลบ และจะเปิดรับรายชื่ออีกครั้ง")) return;
    setResetting(true); setMessage("");
    try {
      const r = await fetch("/api/admin/reset", { method: "POST" });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || "เริ่มกิจกรรมใหม่ไม่สำเร็จ");
      setWinner(null); await load(); setMessage("เริ่มกิจกรรมรอบใหม่แล้ว เปิดรับรายชื่อเรียบร้อย");
    } catch (error) { setMessage(error instanceof Error ? error.message : "เริ่มกิจกรรมใหม่ไม่สำเร็จ"); }
    finally { setResetting(false); }
  }
  async function copyJoinLink() {
    const link = `${origin}/?round=${roundToken}`;
    try { await navigator.clipboard.writeText(link); setMessage("คัดลอกลิงก์กิจกรรมรอบนี้แล้ว"); }
    catch { setMessage(`ลิงก์กิจกรรม: ${link}`); }
  }
  async function remove(id: string) { await fetch(`/api/admin/entries/${id}`, { method: "DELETE" }); await load(); }
  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); setLogged(false); }
  if (!logged) return <main className="login-wrap"><Link href="/" className="back-link">← กลับหน้าร่วมกิจกรรม</Link><form className="login-card" onSubmit={login}><div className="brand-mark">✦</div><div className="eyebrow">ADMIN ACCESS</div><h1>เข้าสู่ระบบแอดมิน</h1><p>จัดการรายชื่อและสุ่มผู้โชคดี</p><label>รหัสผ่าน<input type="password" value={password} onChange={e => setPassword(e.target.value)} autoFocus required /></label><button className="primary-button">เข้าสู่ระบบ</button>{message && <p className="notice error">{message}</p>}</form></main>;
  return <main className="admin-page"><header className="admin-top"><Link className="brand" href="/">✦ GACHA LIVE <span>ADMIN</span></Link><div className="admin-actions"><a className="stream-link" href="/stream" target="_blank">เปิดหน้าสตรีม ↗</a><button className="quiet-button" onClick={logout}>ออกจากระบบ</button></div></header>
    <section className="admin-heading"><div><div className="eyebrow">GIVEAWAY CONTROL ROOM</div><h1>จัดการกิจกรรม</h1><p>จัดรายชื่อ ตั้งค่ากิจกรรม และสุ่มผู้โชคดี</p></div><span className={`state-pill ${open ? "is-open" : "is-closed"}`}><span/> {open ? "เปิดรับรายชื่อ" : "ปิดรับรายชื่อ"}</span></section>
      <section className="admin-grid"><div className="admin-main"><div className="stats"><article className="stat-card"><span>ผู้เข้าร่วมทั้งหมด</span><strong>{entries.length}</strong><small>รายชื่อในกิจกรรม</small></article><article className="stat-card"><span>ลิงก์ผู้เข้าร่วมรอบนี้</span><strong className="link-value">{origin}/?round={roundToken || "…"}</strong><button className="refresh-button" onClick={() => void copyJoinLink()} disabled={!roundToken}>คัดลอกลิงก์</button><small>กดเริ่มกิจกรรมใหม่แล้วลิงก์จะเปลี่ยน</small></article></div>
      <section className="panel"><div className="panel-head"><div><h2>รายชื่อผู้เข้าร่วม</h2><p>รายชื่อใหม่อัปเดตอัตโนมัติ · สุ่มแล้วชื่อผู้โชคดีจะถูกนำออกจากรายชื่อ</p></div><button className="refresh-button" onClick={() => void load()}>↻ รีเฟรช</button></div>
        {similarPairs.length > 0 && <aside className="similarity-alert" aria-label="รายชื่อที่คล้ายกัน"><strong>⚠ พบชื่อที่คล้ายกัน {similarPairs.length} คู่</strong><p>เป็นเพียงจุดสังเกต กรุณาตรวจสอบด้วยตนเอง ระบบไม่ได้ยืนยันว่าเป็นบัญชีเดียวกัน</p><ul>{similarPairs.map(pair => <li key={`${pair.left.id}-${pair.right.id}`}><b>{pair.left.display_name} (@{pair.left.roblox_username})</b> ↔ <b>{pair.right.display_name} (@{pair.right.roblox_username})</b><small>{pair.matches.join(" · ")}</small></li>)}</ul></aside>}
        <div className="table-wrap"><table><thead><tr><th>ลำดับ</th><th>ชื่อที่แสดง</th><th>ชื่อ Roblox</th><th>ชื่อช่อง YouTube</th><th>เข้าร่วมเมื่อ</th><th/></tr></thead><tbody>{entries.map((e, index) => <tr key={e.id}><td><b>#{(index + 1).toLocaleString("th-TH")}</b></td><td className="name-cell">{e.display_name}</td><td>@{e.roblox_username}</td><td>{e.youtube_display_name || "—"}</td><td>{new Date(e.created_at).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })}</td><td><button className="delete-button" onClick={() => void remove(e.id)}>ลบ</button></td></tr>)}{entries.length === 0 && <tr><td colSpan={6} className="empty-row">ยังไม่มีผู้เข้าร่วม แชร์ลิงก์กิจกรรมเพื่อเริ่มรับรายชื่อ</td></tr>}</tbody></table></div>
        <button className="draw-button" onClick={() => void draw()} disabled={!entries.length}>✦ <span>สุ่มผู้โชคดี</span><small>สุ่ม 1 รายชื่อและนำออกจากคิว</small></button>
        {winner && <div className="winner-result"><span>🎉 ผู้โชคดีรอบล่าสุด</span><strong>{winner.display_name}</strong><small>ชื่อ Roblox: @{winner.roblox_username}</small></div>}{message && <p className={`notice ${message.startsWith("เริ่มกิจกรรมรอบใหม่") || message.startsWith("คัดลอกลิงก์") ? "success" : "error"}`}>{message}</p>}</section>
      </div><aside className="panel settings"><div className="eyebrow">SETTINGS</div><h2>ตั้งค่ากิจกรรม</h2><label>ชื่อกิจกรรม<input value={title} maxLength={100} onChange={e => setTitle(e.target.value)} /></label><label className="toggle-row"><span><b>รับรายชื่อ</b><small>ผู้เข้าร่วมลงชื่อได้เมื่อเปิด</small></span><input type="checkbox" checked={open} onChange={e => setOpen(e.target.checked)}/></label><button className="secondary-button" onClick={() => void save()}>บันทึกการตั้งค่า</button><button className="reset-button" onClick={() => void resetGiveaway()} disabled={resetting}>{resetting ? "กำลังเริ่มใหม่…" : "เริ่มกิจกรรมใหม่"}</button><p className="reset-help">ล้างรายชื่อและผลสุ่มเก่า แล้วเปิดรับรายชื่ออีกครั้ง</p><div className="setting-note">หน้า overlay สำหรับ OBS <a href="/stream" target="_blank">/stream ↗</a></div></aside></section>
    <footer className="admin-footer">Gacha Live · กิจกรรมของคุณในไลฟ์นี้</footer></main>;
}
