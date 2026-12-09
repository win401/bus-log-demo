/** 운영 계정·서버 연결을 포함하지 않는 공개 데모 공통 레이아웃. */
import type { Metadata, Viewport } from "next";
import { DemoProvider } from "@/components/demo/DemoProvider";
import { DemoShell } from "@/components/demo/DemoShell";
import "./globals.css";
import "./demo/demo.css";

export const metadata: Metadata = {
  title: "배차 관리 시스템 | 공개 데모",
  description: "가상 데이터로 체험하는 관리자 배차와 기사 운행일지",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#2563eb" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ko" suppressHydrationWarning><body className="min-h-screen bg-surface text-zinc-900 dark:text-zinc-50"><DemoProvider><DemoShell>{children}</DemoShell></DemoProvider></body></html>;
}
