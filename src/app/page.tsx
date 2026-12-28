"use client";

import { FormEvent, useRef, useEffect, useState } from "react";
import styles from "./join.module.css";
import Link from "next/link";
import Image from "next/image";

type Status = { title: string; is_open?: boolean; count: number };
type JoinResult = { display_name?: string; roblox_username?: string; registration_number?: number } | null;

export default function JoinPage() {
  const [status, setStatus] = useState<Status>({ title: "กิจกรรมแจกของในไลฟ์", count: 0 });
  const [roblox, setRoblox] = useState("");
  const [roundToken, setRoundToken] = useState("");
  const [validLink, setValidLink] = useState<boolean | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [youtubeChannelName, setYoutubeChannelName] = useState("");
  const [joined, setJoined] = useState<JoinResult>(null);
  const help = useRef<HTMLDialogElement>(null);
  const [checkedDevice, setCheckedDevice] = useState(false);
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
    if (!token) { setCheckedDevice(true); return; }
    fetch(`/api/join/status?round=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async r => {
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "ตรวจสอบสถานะอุปกรณ์ไม่สำเร็จ");
        if (data.registered) setJoined({});
        setCheckedDevice(true);
      })
      .catch(err => { setMessage(err instanceof Error ? err.message : "ตรวจสอบสถานะอุปกรณ์ไม่สำเร็จ"); setCheckedDevice(true); });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!canRegister) return;
    setMessage(""); setBusy(true);
    try {
      const r = await fetch("/api/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ display_name: displayName, roblox_username: roblox, youtube_display_name: youtubeChannelName, round_token: roundToken }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "ลงชื่อไม่สำเร็จ");
      setJoined({ display_name: displayName.trim(), roblox_username: roblox.trim(), registration_number: data.registration_number });
      setStatus({ ...status, count: status.count + 1 });
    } catch (err) { setMessage(err instanceof Error ? err.message : "เกิดข้อผิดพลาด"); }
    finally { setBusy(false); }
  }



  const blocked = validLink === false ? "เปิดลิงก์กิจกรรมล่าสุดจากแชตในไลฟ์เพื่อเข้าร่วม"
    : status.is_open === false ? "รอบนี้ปิดรับรายชื่อแล้ว"
    : !checkedDevice ? "กำลังตรวจสอบอุปกรณ์…" : "";
  const canRegister = validLink && !blocked && checkedDevice && !busy && !joined;

  return <main className={styles.page}>
    <header className={styles.bar}>
      <div className={styles.brand}>
        <svg viewBox="0 0 56 46" width="51" fill="none" aria-hidden="true">
          <path d="M3 27C3 8 29 5 37 23Q41 31 45 24Q40 22 41 15Q49 15 50 20L55 18Q56 26 50 28C45 49 3 50 3 27Z" fill="#168cff"/>
          <path d="M6 31Q18 37 36 34Q17 47 6 31" fill="#c2faff"/>
          <circle cx="15" cy="24" r="2.5" fill="#082c60"/>
          <path d="M20 7L16 4M26 7L29 2" stroke="#16bdea" strokeWidth="4" strokeLinecap="round"/>
        </svg>
        Mama<span>CH</span>
      </div>
      <button className={styles.help} onClick={() => help.current?.showModal()}><b>?</b> วิธีเข้าร่วม</button>
    </header>
    <div className={styles.grid}>
      <section className={styles.cover}>
        <Image src="/mamach-ocean.webp" alt="" fill priority unoptimized />
        <div className={styles.live}><i/> LIVE GIVEAWAY</div>
        <div className={styles.title}>
          <h1>{status.title}</h1>
          <div><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 4q6 3 0 7M18 14q5 1 4 7"/></svg> ผู้เข้าร่วม <strong>{status.count.toLocaleString("th-TH")}</strong> คน</div>
        </div>
      </section>
      <form className={styles.card} onSubmit={submit}>
        <div className={styles.heading}><span aria-hidden="true">🎟️</span><div><h2>ลงชื่อร่วมกิจกรรม</h2><small>อุปกรณ์นี้ลงชื่อได้ 1 ครั้งต่อรอบ</small></div></div>
        {joined ? <div className={styles.success} role="status">
          <Image src="/chibi/spin-peace.gif" width={142} height={142} unoptimized alt=""/>
          <h2>{joined.roblox_username ? "ลงชื่อสำเร็จแล้ว!" : "อุปกรณ์นี้ลงทะเบียนแล้ว"}</h2>
          {joined.display_name && <strong>{joined.display_name}</strong>}
          {joined.roblox_username && <strong>@{joined.roblox_username}</strong>}
          {youtubeChannelName.trim() && <strong>{youtubeChannelName.trim()}</strong>}
          {joined.registration_number && <strong>ลงทะเบียนลำดับที่ {joined.registration_number.toLocaleString("th-TH")}</strong>}
          <p>{joined.roblox_username ? "รอฟังผลในไลฟ์ได้เลย ขอให้โชคดีนะ" : "ลิงก์รอบนี้ส่งหรือแก้ไขข้อมูลซ้ำไม่ได้ รอรับลิงก์รอบใหม่หลังแอดมินรีเซ็ต"}</p>
        </div> : <>
          <h3><b>1</b><label htmlFor="display-name">ชื่อที่แสดง</label></h3>
          {blocked && <p className={styles.warning} role="status">{blocked}</p>}
          <div className={styles.input}><span>ชื่อ</span><input id="display-name" required minLength={2} maxLength={100} value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="กรอกชื่อที่ต้องการให้แสดง" disabled={!canRegister} /></div>
          <h3><b>2</b><label htmlFor="roblox">ชื่อ Roblox</label></h3>
          <div className={styles.input}><span>@</span><input id="roblox" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]{3,20}" title="ใช้ตัวอักษรอังกฤษ ตัวเลข หรือ _ รวม 3–20 ตัว" value={roblox} onChange={e=>setRoblox(e.target.value)} placeholder="กรอกชื่อผู้ใช้ Roblox" autoCapitalize="none" spellCheck={false} disabled={!canRegister} aria-describedby="hint"/></div>
          <small id="hint">กรอกชื่อผู้ใช้ Roblox (Username) ตามบัญชี กรอกเฉพาะชื่อหลัง @</small>
          <h3><b>3</b><label htmlFor="youtube-channel">ชื่อช่อง YouTube (ถ้ามี)</label></h3>
          <div className={styles.input}><span>▶</span><input id="youtube-channel" maxLength={100} value={youtubeChannelName} onChange={e=>setYoutubeChannelName(e.target.value)} placeholder="กรอกชื่อช่องเพื่อช่วยแอดมินตรวจสอบ" disabled={!canRegister} /></div>
          <small>กรอกเองเพื่อให้แอดมินตรวจสอบ ชื่อช่องนี้ยังไม่ได้ยืนยันกับ YouTube</small>
          <button className={styles.submit} disabled={!canRegister || displayName.trim().length < 2 || roblox.length < 3}>{busy ? "กำลังดำเนินการ…" : status.is_open === false ? "ปิดรับรายชื่อแล้ว" : "ยืนยันการลงชื่อ"} <span>→</span></button>
        </>}
        {message && <p className={styles.warning} role="alert">{message}</p>}
      </form>
    </div>
    <footer><span>MamaCH · Gacha Live</span><Link href="/admin">สำหรับแอดมิน ↗</Link></footer>
    <dialog ref={help} className={styles.modal} aria-labelledby="instructions">
      <h2 id="instructions">วิธีเข้าร่วมกิจกรรม</h2>
      <ol><li>เปิดลิงก์รอบปัจจุบันจากแชตในไลฟ์ MamaCH</li><li>กรอกชื่อที่แสดงและชื่อผู้ใช้ Roblox แล้วกดยืนยัน</li><li>อุปกรณ์นี้ส่งหรือแก้ไขข้อมูลซ้ำไม่ได้ในรอบเดิม</li><li>หลังแอดมินรีเซ็ต ให้ใช้ลิงก์รอบใหม่เพื่อลงชื่ออีกครั้ง</li></ol>
      <button className={styles.submit} onClick={()=>help.current?.close()}>เข้าใจแล้ว</button>
    </dialog>
  </main>;
}
