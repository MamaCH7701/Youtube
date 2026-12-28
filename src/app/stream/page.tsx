"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

type Reveal = { display_name: string; roblox_username: string; created_at: string } | null;
export default function StreamPage() {
  const [winner, setWinner] = useState<Reveal>(null);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("preview") === "1") {
      setWinner({ display_name: "ผู้โชคดีตัวอย่าง", roblox_username: "Mali_Star", created_at: new Date().toISOString() });
      const previewTimer = window.setTimeout(() => setWinner(null), 10_000);
      return () => window.clearTimeout(previewTimer);
    }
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
  return <main className={`stream-screen ${winner ? "has-winner" : "waiting"}`} aria-live="polite">
    {winner && <div className="machine-scene train-scene" key={winner.created_at}>
      <div className="train-arrival-glow" aria-hidden="true" />
      <div className="train-overlay">
        <Image className="train-art" src="/stream/gacha-train.png" width={2048} height={1024} unoptimized alt="รถไฟกาชาสีฟ้าจอดเปิดประตูกลางจอ" />
        <div className="train-winner-name">{winner.display_name}</div>
      </div>
      <span className="train-spark train-spark-one" aria-hidden="true">✦</span>
      <span className="train-spark train-spark-two" aria-hidden="true">✧</span>
    </div>}
  </main>;
}
