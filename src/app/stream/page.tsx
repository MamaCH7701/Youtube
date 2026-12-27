"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Reveal = { display_name: string; roblox_username: string; created_at: string } | null;
export default function StreamPage() {
  const [winner, setWinner] = useState<Reveal>(null);
  useEffect(() => {
    let active = true;
    let currentWinnerKey: string | null = null;
    let hideTimer: number | undefined;
    const update = async () => {
      try {
        const r = await fetch("/api/stream", { cache: "no-store" });
        const d = await r.json();
        if (!active) return;
        const nextWinner: Reveal = d.winner ?? null;
        const nextKey = nextWinner ? `${nextWinner.created_at}:${nextWinner.roblox_username}` : null;
        if (nextKey === currentWinnerKey) return;
        currentWinnerKey = nextKey;
        if (hideTimer !== undefined) window.clearTimeout(hideTimer);
        if (!nextWinner) {
          setWinner(null);
          return;
        }
        const drawnAt = Date.parse(nextWinner.created_at);
        const remaining = Number.isFinite(drawnAt) ? 10_000 - (Date.now() - drawnAt) : 10_000;
        if (remaining <= 0) {
          setWinner(null);
          return;
        }
        setWinner(nextWinner);
        hideTimer = window.setTimeout(() => setWinner(null), remaining);
      } catch {}
    };
    void update();
    const id = window.setInterval(update, 2500);
    return () => {
      active = false;
      window.clearInterval(id);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, []);
  return <main className={`stream-screen ${winner ? "has-winner" : "waiting"}`}>
    <div className="machine-scene"><div className="machine-glow"/><div className="spark s1">✦</div><div className="spark s2">✧</div><div className="spark s3">✦</div><div className="machine"><div className="machine-top">GACHA <span>✦</span></div><div className="machine-globe"><div className="ball ball-a"/><div className="ball ball-b"/><div className="ball ball-c"/><div className="ball ball-d"/><div className="ball ball-e"/><div className="ball ball-f"/><div className="ball ball-g"/></div><div className="machine-base"><div className="machine-knob"/><div className="machine-slot"/></div></div>
      <div className={`capsule ${winner ? "capsule-open" : "capsule-bob"}`}><div className="capsule-top"/><div className="capsule-bottom"/><span>✦</span></div>
      <div className={`reveal-content ${winner ? "winner-reveal" : ""}`} key={winner?.created_at ?? "waiting"}>{winner ? <><div className="winner-card"><div className="rare-tag">✦ ULTRA RARE ✦</div><div className="winner-label">ผู้โชคดี</div><div className="winner-name">{winner.display_name}</div><div className="winner-id">ไอดี Roblox: {winner.roblox_username}</div><div className="confetti">✦　✧　✦　✧　✦</div></div><Image className="winner-mascot" src="/chibi/candy-jump.gif" width={168} height={168} unoptimized alt="" aria-hidden="true" /></> : <><div className="waiting-ball">?</div><div className="waiting-title">รอลุ้นผู้โชคดี</div><div className="waiting-sub">แอดมินกำลังเตรียมสุ่มรายชื่อ…</div></>}</div>
    </div>
  </main>;
}
