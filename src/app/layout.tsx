import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gacha Live | สุ่มผู้โชคดี",
  description: "เว็บร่วมกิจกรรมและสุ่มผู้โชคดีสำหรับไลฟ์สตรีม",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
