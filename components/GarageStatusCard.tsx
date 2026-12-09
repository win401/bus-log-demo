"use client";

/**
 * 차고지 출발/도착 km 요약 카드 — 홈 화면(app/page.tsx)에서 운행중/휴식중/운행완료 상태일 때 표시.
 *
 * 원래 이 마크업이 app/page.tsx 안에 "운행중" 카드와 "운행완료" 카드로 각각 인라인 작성돼 있어
 * 아이콘+라벨+값 한 줄 구조가 3곳(운행중 1곳 + 운행완료 2곳)에 복붙돼 있었다. 스타일을 하나만
 * 고치고 나머지를 놓치기 쉬웠던 문제를 없애기 위해 이 컴포넌트로 모았다.
 */

import type { ReactNode } from "react";
import { MapPin, Flag, Play, CheckCircle2 } from "lucide-react";

interface GarageStatusCardProps {
  /** idle은 이 카드를 표시하지 않으므로 제외 */
  status: "driving" | "resting" | "completed";
  garageStartKm?: number | null;
  garageEndKm?: number | null;
}

/** 아이콘(선택) + 라벨 + 값 한 줄. emphasize=true면 "총 주행거리" 강조 행 스타일. */
function SummaryRow({
  icon,
  label,
  value,
  emphasize = false,
}: {
  icon?: ReactNode;
  label: string;
  value: string;
  emphasize?: boolean;
}) {
  return (
    <div
      className={`px-4 flex items-center justify-between ${
        emphasize ? "py-3 bg-emerald-50/80 dark:bg-emerald-900/10" : "py-2.5"
      }`}
    >
      {icon ? (
        <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
          {icon}
          {label}
        </div>
      ) : (
        <span
          className={
            emphasize
              ? "text-sm font-medium text-zinc-700 dark:text-zinc-300"
              : "text-sm text-zinc-600 dark:text-zinc-400"
          }
        >
          {label}
        </span>
      )}
      <span
        className={
          emphasize
            ? "text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums"
            : "text-sm font-medium text-zinc-800 dark:text-zinc-200 tabular-nums"
        }
      >
        {value}
      </span>
    </div>
  );
}

export function GarageStatusCard({ status, garageStartKm, garageEndKm }: GarageStatusCardProps) {
  if (status === "driving" || status === "resting") {
    if (garageStartKm == null) return null;
    return (
      <div className="mb-4 rounded-xl border border-accent/30 bg-accent/5 dark:bg-accent/10 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 bg-accent/10 dark:bg-accent/15 border-b border-accent/20">
          <Play size={14} className="text-accent" />
          <span className="text-xs font-semibold text-accent">
            {status === "resting" ? "휴식중" : "운행중"}
          </span>
        </div>
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <MapPin size={15} className="text-emerald-500 shrink-0" />
            차고지 출발
          </div>
          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {garageStartKm.toLocaleString()} km
          </span>
        </div>
      </div>
    );
  }

  /* status === "completed" */
  const hasStart = garageStartKm != null;
  const hasEnd = garageEndKm != null;

  return (
    <div className="mb-4 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-emerald-100/60 dark:bg-emerald-900/20 border-b border-emerald-200/60 dark:border-emerald-800/30">
        <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">오늘 운행 완료</span>
      </div>
      <div className="divide-y divide-emerald-100 dark:divide-emerald-800/30">
        {hasStart && (
          <SummaryRow
            icon={<MapPin size={15} className="text-emerald-500 shrink-0" />}
            label="차고지 출발"
            value={`${garageStartKm!.toLocaleString()} km`}
          />
        )}
        {hasEnd && (
          <SummaryRow
            icon={<Flag size={15} className="text-blue-500 shrink-0" />}
            label="차고지 도착"
            value={`${garageEndKm!.toLocaleString()} km`}
          />
        )}
        {hasStart && hasEnd && (
          <SummaryRow
            emphasize
            label="총 주행거리"
            value={`${Math.max(0, garageEndKm! - garageStartKm!).toLocaleString()} km`}
          />
        )}
      </div>
    </div>
  );
}
