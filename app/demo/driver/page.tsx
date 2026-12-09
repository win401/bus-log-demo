"use client";

/** 정적 배포에서도 URL로 가상 기사를 선택하는 모바일 화면. */
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DemoDriverView } from "@/components/demo/DemoDriverView";

function DriverScreen() {
  const params = useSearchParams();
  const id = params.get("id") ?? "driver-1";
  return <DemoDriverView key={id} driverId={id} />;
}

export default function DriverPage() {
  return <Suspense fallback={<p className="demo-loading">기사 화면을 준비하고 있습니다.</p>}><DriverScreen /></Suspense>;
}
