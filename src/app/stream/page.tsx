"use client";

import { useEffect, useState } from "react";

type Reveal = { display_name: string; roblox_username: string; created_at: string } | null;
export default function StreamPage() {
  const [winner, setWinner] = useState<Reveal>(null); const [title, setTitle] = useState("กิจกรรมแจกของในไลฟ์"); const [count, setCount] = useState(0); const [isOpen, setOpen] = useState(true);
  useEffect(() => {
    let active = true;
    const update = async () => { try { const r = await fetch("/api/stream", { cache: "no-store" }); const d = await r.json(); if (!active) return; setTitle(d.title); setCount(d.count); setOpen(d.is_open !== false); setWinner(d.winner); } catch {} };
    void update(); const id = window.setInterval(update, 2500); return () => { active = false; window.clearInterval(id); };
  }, []);
  return <main className={`stream-screen ${winner ? "has-winner" : "waiting"}`}>
    <div className="stream-top"><span className="stream-brand">✦ GACHA LIVE</span><span className="live-chip"><i/> LIVE</span></div>
    <div className="stream-copy"><div className="eyebrow">{isOpen ? "LUCKY DRAW" : "DRAW COMPLETE"}</div><h1>{title}</h1><p>{winner ? "ยินดีกับผู้โชคดีของเรา!" : `มีผู้ร่วมกิจกรรม ${count} คน · รอลุ้นไปพร้อมกัน`}</p></div>
    <div className="machine-scene"><div className="machine-glow"/><div className="spark s1">✦</div><div className="spark s2">✧</div><div className="spark s3">✦</div><div className="machine"><div className="machine-top">GACHA <span>✦</span></div><div className="machine-globe"><div className="ball ball-a"/><div className="ball ball-b"/><div className="ball ball-c"/><div className="ball ball-d"/><div className="ball ball-e"/><div className="ball ball-f"/><div className="ball ball-g"/></div><div className="machine-base"><div className="machine-knob"/><div className="machine-slot"/></div></div>
      <div className={`capsule ${winner ? "capsule-open" : "capsule-bob"}`}><div className="capsule-top"/><div className="capsule-bottom"/><span>✦</span></div>
      <div className="reveal-content" key={winner?.created_at ?? "waiting"}>{winner ? <><div className="rare-tag">✦ ULTRA RARE ✦</div><div className="winner-label">ผู้โชคดี</div><div className="winner-name">{winner.display_name}</div><div className="winner-id">ไอดี Roblox: {winner.roblox_username}</div><div className="confetti">✦　✧　✦　✧　✦</div></> : <><div className="waiting-ball">?</div><div className="waiting-title">รอลุ้นผู้โชคดี</div><div className="waiting-sub">แอดมินกำลังเตรียมสุ่มรายชื่อ…</div></>}</div>
    </div><div className="stream-foot">ขอแสดงความยินดีด้วยนะ! <span>🎉</span></div>
  </main>;
}
