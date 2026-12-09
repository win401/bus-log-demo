"use client";
/**
 * 기사 헤더 — 프로필·운행 상태·알림 + sticky 시계 바.
 * IntersectionObserver로 stuck 감지 → 시계 확대 + 미니 정보 표시 (iOS 급 애니메이션).
 */

import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import { Calendar, Bus, User, Bell } from "lucide-react";
import { useToday } from "@/hooks/useToday";
import type { DrivingStatus } from "@/lib/driverStatus";
import { gsap } from "@/hooks/useGSAP";

/* ── 상태별 스타일 맵 ── */
const STATUS_STYLE: Record<
  DrivingStatus,
  { dot: string; text: string; label: string }
> = {
  idle: {
    dot: "bg-zinc-400 dark:bg-zinc-500",
    text: "text-zinc-500 dark:text-zinc-400",
    label: "대기",
  },
  driving: {
    dot: "bg-emerald-500 dark:bg-emerald-400 animate-pulse",
    text: "text-emerald-600 dark:text-emerald-400",
    label: "운행중",
  },
  resting: {
    dot: "bg-amber-500 dark:bg-amber-400",
    text: "text-amber-600 dark:text-amber-400",
    label: "휴식중",
  },
  completed: {
    dot: "bg-blue-500 dark:bg-blue-400",
    text: "text-blue-600 dark:text-blue-400",
    label: "운행완료",
  },
};

interface DriverHeaderProps {
  driverName: string;
  vehicleId: string;
  profileImageUrl?: string | null;
  driverStatus?: DrivingStatus | null;
  unreadNotificationCount?: number;
  onNotificationClick?: () => void;
  /** 오늘 배차 진행률 (0~100). 시계 바 하단에 얇은 프로그레스로 표시 */
  progressPercent?: number;
}

export function DriverHeader({
  driverName,
  vehicleId,
  profileImageUrl,
  driverStatus = null,
  unreadNotificationCount = 0,
  onNotificationClick,
  progressPercent = 0,
}: DriverHeaderProps) {
  const { dateLabel, currentTimeWithSeconds } = useToday();

  /* ── IntersectionObserver: 센티넬이 뷰포트를 벗어나면 stuck ── */
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [isStuck, setIsStuck] = useState(false);
  const miniInfoRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLParagraphElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* ── GSAP: stuck 전환 애니메이션 (transform + opacity, GPU 최적화) ── */
  useEffect(() => {
    const ease = "power2.inOut";
    const duration = 0.3;

    if (miniInfoRef.current) {
      gsap.to(miniInfoRef.current, {
        height: isStuck ? "auto" : 0,
        opacity: isStuck ? 1 : 0,
        marginBottom: isStuck ? 4 : 0,
        duration,
        ease,
      });
    }
    if (clockRef.current) {
      gsap.to(clockRef.current, {
        fontSize: isStuck ? "1.875rem" : "1.5rem",
        duration,
        ease,
      });
    }
    if (progressBarRef.current) {
      gsap.to(progressBarRef.current, {
        height: isStuck ? 3 : 0,
        marginTop: isStuck ? 8 : 0,
        opacity: isStuck ? 1 : 0,
        duration,
        ease,
      });
    }
  }, [isStuck]);

  const s = driverStatus ? STATUS_STYLE[driverStatus] : null;

  return (
    <>
      <div className="pt-safe-top">
        <header className="px-4 py-4">
          <div className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-accent/15 text-accent overflow-hidden">
                  {profileImageUrl ? (
                    <Image
                      src={profileImageUrl}
                      alt=""
                      width={40}
                      height={40}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    <User size={20} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-zinc-900 dark:text-zinc-100 text-lg break-words flex items-center gap-2 flex-wrap">
                    안녕하세요, {driverName} 기사님
                    {s && (
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                        <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${s.dot}`} aria-hidden />
                        <span className={s.text}>{s.label}</span>
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                    <span className="flex items-center gap-1" suppressHydrationWarning>
                      <Calendar size={14} aria-hidden />
                      {dateLabel}
                    </span>
                    <span className="flex items-center gap-1">
                      <Bus size={14} aria-hidden />
                      {vehicleId}호
                    </span>
                  </div>
                </div>
              </div>
              <div className="shrink-0 flex items-center gap-0.5">
                {onNotificationClick ? (
                  <button
                    type="button"
                    onClick={onNotificationClick}
                    className="relative p-2 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200 touch-manipulation active:scale-95"
                    aria-label={unreadNotificationCount > 0 ? `알림 ${unreadNotificationCount}건` : "알림"}
                  >
                    <Bell size={20} aria-hidden />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" aria-hidden />
                    )}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* 센티넬: 이 요소가 뷰포트 밖으로 나가면 sticky 바가 "stuck" 상태 */}
      <div ref={sentinelRef} className="h-0 w-full" aria-hidden />

      {/* ── Sticky 시계 바 ── */}
      <div
        className={[
          "sticky top-0 z-10 backdrop-blur px-4",
          isStuck
            ? "bg-surface/98 dark:bg-surface/98 shadow-sm py-2.5"
            : "bg-surface/95 dark:bg-surface/95 py-3",
        ].join(" ")}
        style={{ transition: "padding 0.3s ease, background 0.3s ease, box-shadow 0.3s ease" }}
      >
        {/* 드라이버 미니 정보: GSAP이 높이/투명도 제어 */}
        <div
          ref={miniInfoRef}
          className="flex items-center justify-center gap-2 overflow-hidden"
          style={{ height: 0, opacity: 0 }}
        >
          {s && (
            <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${s.dot}`} aria-hidden />
          )}
          {s && (
            <span className={`text-xs font-semibold ${s.text}`}>{s.label}</span>
          )}
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {driverName} 기사님 · {vehicleId}호
          </span>
        </div>

        {/* 시계: GSAP이 fontSize 제어 */}
        <p
          ref={clockRef}
          className="text-center font-mono font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums text-2xl"
          suppressHydrationWarning
        >
          {currentTimeWithSeconds}
        </p>

        {/* ── 하단 프로그레스 바: GSAP이 높이/투명도 제어 ── */}
        <div
          ref={progressBarRef}
          className="relative w-full rounded-full bg-zinc-200/80 dark:bg-zinc-700/60 overflow-visible"
          style={{ height: 0, opacity: 0 }}
        >
          {/* 초록 채움 바 */}
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500"
            style={{
              width: `${progressPercent}%`,
              transition: "width 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
            }}
          />
          {/* 🚌 버스 + 💨 매연 — 채워진 끝 지점 */}
          {progressPercent > 0 && (
            <div
              className="absolute top-1/2 flex items-center pointer-events-none"
              style={{
                left: `${progressPercent}%`,
                transform: "translate(-100%, -50%)",
                transition: "left 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
              }}
            >
              <span className="text-[10px] opacity-40 -mr-0.5">💨</span>
              <span className="text-sm leading-none drop-shadow-sm">🚌</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
