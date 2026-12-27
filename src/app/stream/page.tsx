"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Reveal = { display_name: string; roblox_username: string; youtube_display_name?: string | null; youtube_avatar_url?: string | null; created_at: string } | null;
export default function StreamPage() {
  const [winner, setWinner] = useState<Reveal>(null);
  useEffect(() => {
    let active = true;
    const update = async () => { try { const r = await fetch("/api/stream", { cache: "no-store" }); const d = await r.json(); if (!active) return; setWinner(d.winner); } catch {} };
    void update(); const id = window.setInterval(update, 2500); return () => { active = false; window.clearInterval(id); };
  }, []);
  return <main className={`stream-screen ${winner ? "has-winner" : "waiting"}`}>
    <div className="machine-scene"><div className="machine-glow"/><div className="spark s1">✦</div><div className="spark s2">✧</div><div className="spark s3">✦</div><div className="machine"><div className="machine-top">GACHA <span>✦</span></div><div className="machine-globe"><div className="ball ball-a"/><div className="ball ball-b"/><div className="ball ball-c"/><div className="ball ball-d"/><div className="ball ball-e"/><div className="ball ball-f"/><div className="ball ball-g"/></div><div className="machine-base"><div className="machine-knob"/><div className="machine-slot"/></div></div>
      <div className={`capsule ${winner ? "capsule-open" : "capsule-bob"}`}><div className="capsule-top"/><div className="capsule-bottom"/><span>✦</span></div>
      <div className={`reveal-content ${winner ? "winner-reveal" : ""}`} key={winner?.created_at ?? "waiting"}>{winner ? <><div className="winner-card"><div className="rare-tag">✦ ULTRA RARE ✦</div><div className="winner-label">ผู้โชคดี</div><div className="winner-avatar-wrap">{winner.youtube_avatar_url ? <Image className="winner-avatar" src={winner.youtube_avatar_url} width={86} height={86} unoptimized alt="รูปโปรไฟล์ YouTube ผู้ชนะ" referrerPolicy="no-referrer" /> : <div className="winner-avatar fallback">Y</div>}<span className="winner-youtube-mark">▶</span></div><div className="winner-source">บัญชี YouTube ที่เชื่อมต่อ</div><div className="winner-name">{winner.youtube_display_name || winner.display_name}</div><div className="winner-id">ไอดี Roblox: {winner.roblox_username}</div><div className="confetti">✦　✧　✦　✧　✦</div></div><Image className="winner-mascot" src="/chibi/candy-jump.gif" width={168} height={168} unoptimized alt="" aria-hidden="true" /></> : <><div className="waiting-ball">?</div><div className="waiting-title">รอลุ้นผู้โชคดี</div><div className="waiting-sub">แอดมินกำลังเตรียมสุ่มรายชื่อ…</div></>}</div>
    </div>
  </main>;
}
