"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

type Status = { title: string; is_open?: boolean; count: number };
type YouTubeProfile = { channel_id: string; display_name: string; avatar_url: string };
type YouTubeSession = { configured: boolean; connected: boolean; profile?: YouTubeProfile };

export default function JoinPage() {
  const [status, setStatus] = useState<Status>({ title: "กิจกรรมแจกของในไลฟ์", count: 0 });
  const [roblox, setRoblox] = useState("");
  const [roundToken, setRoundToken] = useState("");
  const [validLink, setValidLink] = useState(false);
  const [session, setSession] = useState<YouTubeSession | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const token = query.get("round") || "";
    const error = query.get("yt_error");
    setRoundToken(token);
    setValidLink(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token));
    if (error) setMessage(error);
    fetch("/api/stream").then(r => r.json()).then(s => setStatus(s)).catch(() => {});
    fetch(`/api/youtube/session?round=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(r => r.json()).then(s => setSession(s)).catch(() => setSession({ configured: false, connected: false }));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault(); setMessage(""); setBusy(true);
    try {
      const r = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ roblox_username: roblox, round_token: roundToken }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "ลงชื่อไม่สำเร็จ");
      setMessage("ลงชื่อสำเร็จ! ขอให้โชคดีนะ 🎉"); setRoblox("");
      setStatus({ ...status, count: status.count + 1 });
    } catch (err) { setMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด"); }
    finally { setBusy(false); }
  }

  async function disconnectYouTube() {
    await fetch("/api/youtube/logout", { method: "POST" });
    setSession(session ? { ...session, connected: false, profile: undefined } : null);
    setMessage("ออกจากบัญชี YouTube แล้ว");
  }

  const canRegister = validLink && session?.connected && status.is_open !== false;
  return <main className="join-page join-page-gacha">
    <nav className="topbar join-topbar"><Link className="brand" href="/">✦ GACHA <span>LIVE</span></Link><Link className="admin-link" href="/admin">หน้าแอดมิน ↗</Link></nav>
    <section className="join-hero join-hero-gacha">
      <div className="hero-mascot"><Image src="/chibi/lightstick.gif" alt="มาสคอต Gacha Live" width={190} height={190} unoptimized /></div>
      <div className="eyebrow"><span className="live-dot"/> LIVE GIVEAWAY</div>
      <h1>{status.title}</h1>
      <p>ยืนยันบัญชี YouTube ก่อนรับสิทธิ์</p>
      <div className="participant-count">👥 <b>{status.count}</b> คนร่วมกิจกรรม</div>
    </section>
    <form className="join-card" onSubmit={submit}>
      <div className="form-title"><span>🎟️</span><div><h2>ลงชื่อร่วมสนุก</h2><p>ใช้ชื่อช่อง YouTube ที่เชื่อมต่อเพื่อยืนยันบัญชี</p></div></div>
      {!validLink && <p className="notice error">ลิงก์กิจกรรมไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่จากแอดมิน</p>}
      {session?.connected && session.profile ? <div className="youtube-profile">
        <Image src={session.profile.avatar_url} width={52} height={52} unoptimized alt="รูปโปรไฟล์ YouTube" referrerPolicy="no-referrer" />
        <div><small>เชื่อมบัญชี YouTube แล้ว</small><strong>{session.profile.display_name}</strong><span>ใช้ 1 บัญชีได้ 1 สิทธิ์ต่อรอบ</span></div>
        <button type="button" className="account-change" onClick={() => void disconnectYouTube()}>เปลี่ยน</button>
      </div> : <section className="youtube-connect">
        {session?.configured === false ? <>
          <div className="oauth-unconfigured"><strong>ยังเชื่อมต่อ YouTube ไม่ได้</strong><span>ระบบยังตั้งค่าการเข้าสู่ระบบไม่ครบ</span></div>
        </> : <>
          <a className="youtube-login-button" href={`/api/youtube/login?round=${encodeURIComponent(roundToken)}`} aria-disabled={!validLink || status.is_open === false}><span className="youtube-play-icon">▶</span><span>เข้าสู่ระบบด้วยบัญชี YouTube</span></a>
          <div className="one-account-badge"><span>✓</span> หนึ่งบัญชี YouTube รับได้ 1 สิทธิ์ต่อรอบ</div>
        </>}
      </section>}
      <label>ไอดี Roblox<input required minLength={3} maxLength={20} value={roblox} onChange={e => setRoblox(e.target.value)} placeholder="กรอกไอดี Roblox" autoCapitalize="none" disabled={!canRegister} /></label>
      <button className="primary-button" disabled={busy || !canRegister}>{busy ? "กำลังบันทึก…" : status.is_open === false ? "ปิดรับรายชื่อแล้ว" : "🎁  เข้าร่วมกิจกรรม"}</button>
      {message && <p className={`notice ${message.includes("สำเร็จ") ? "success" : "error"}`}>{message}</p>}
      <p className="form-foot">หลังเข้าสู่ระบบ กรอกไอดี Roblox เพื่อรับสิทธิ์</p>
    </form>
    <div className="signup-decor"><Image src="/chibi/walk.gif" alt="" width={146} height={146} unoptimized aria-hidden="true" /></div>
    <section className="prize-peek"><span>ตัวอย่างของรางวัลในกิจกรรม</span><div><Image src="/prizes/soul-king.png" width={90} height={90} unoptimized alt="การ์ดตัวละคร"/><Image src="/prizes/chain-item.png" width={90} height={90} unoptimized alt="ไอเทมในเกม"/><Image src="/prizes/rare-characters.png" width={160} height={90} unoptimized alt="การ์ดตัวละครหายาก"/></div></section>
    <footer>โชคดีนะ แล้วเจอกันตอนประกาศผล ✨</footer>
  </main>;
}
