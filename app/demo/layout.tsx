/** 공개용 데모 레이아웃. DB·푸시·위치·AI 호출 없이 가상 데이터만 사용한다. */
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "배차 관리 시스템 | 공개 데모",
  description: "가상 데이터로 체험하는 관리자 배차 현황과 기사 운행일지",
  robots: { index: false, follow: false },
};

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return children;
}
