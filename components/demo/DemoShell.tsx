"use client";

/** 공개 데모 공통 탐색·테마·초기화. 운영 로그인 정보는 읽거나 쓰지 않는다. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bus, LayoutDashboard, Smartphone, RotateCcw, Sun, Moon } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useDemo } from "./DemoProvider";

export function DemoShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { reset, message } = useDemo();
  const [dark, setDark] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const previousDark = root.classList.contains("dark");
    const previousScale = ["font-scale-large", "font-scale-xlarge"].filter(name => root.classList.contains(name));
    root.classList.remove("dark", ...previousScale);
    return () => {
      root.classList.toggle("dark", previousDark);
      root.classList.add(...previousScale);
    };
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);

  return (
    <div className="demo">
      <header className="demo-topbar">
        <Link href="/demo" className="demo-brand"><Bus size={24} aria-hidden /><span>배차 관리 시스템<small>공개 데모 · 가상 데이터</small></span></Link>
        <div className="demo-toolbar">
          <nav aria-label="데모 화면 선택" className="demo-segment">
            <Link href="/demo" aria-current={pathname === "/demo" || pathname === "/" ? "page" : undefined}><LayoutDashboard size={16} aria-hidden />관리자</Link>
            <Link href="/demo/driver" aria-current={pathname === "/demo/driver" ? "page" : undefined}><Smartphone size={16} aria-hidden />기사</Link>
          </nav>
          <button className="demo-icon" title={dark ? "라이트 모드" : "다크 모드"} aria-label={dark ? "라이트 모드" : "다크 모드"} onClick={() => setDark(value => !value)}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="demo-icon" title="가상 데이터 초기화" aria-label="가상 데이터 초기화" onClick={() => setConfirmReset(true)}><RotateCcw size={18} /></button>
        </div>
      </header>
      {children}
      <div role="status" aria-live="polite" className={message ? "demo-toast" : "sr-only"}>{message}</div>
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="가상 데이터 초기화" maxWidth="sm">
        <div className="p-4 space-y-4"><p>이 브라우저에서 작성한 데모 배차와 운행 기록을 초기 상태로 되돌릴까요?</p><div className="flex gap-2 justify-end">
          <Button variant="secondary" onClick={() => setConfirmReset(false)}>취소</Button>
          <Button onClick={() => { reset(); setConfirmReset(false); }}>초기화</Button>
        </div></div>
      </Modal>
    </div>
  );
}
