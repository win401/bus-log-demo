"use client";

/** 노선 카드 — 개별 배차 항목을 카드 형태로 표시, 실적 작성 버튼 포함. */

import { Clock, MapPin, FileEdit, Check } from "lucide-react";
import type { ScheduleItem } from "@/types/bus";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface ScheduleCardProps {
  item: ScheduleItem;
  onWrite: (item: ScheduleItem) => void;
  readOnly?: boolean;
}

/** 1000 단위마다 콤마 (예: 12345 → 12,345) */
function formatKm(n: number): string {
  const [int, dec] = String(n).split(".");
  const withComma = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return dec != null ? `${withComma}.${dec}` : withComma;
}

function formatLogSummary(log: ScheduleItem["log"]) {
  if (!log) return null;
  const parts: string[] = [];
  parts.push(`출발 ${formatKm(log.startKm)}km`);
  if (log.endKm != null) parts.push(`도착 ${formatKm(log.endKm)}km`);
  if (log.passengerCount != null) parts.push(`승객 ${log.passengerCount}명`);
  return parts.join(" · ");
}

const statusBadge: Record<ScheduleItem["status"], { label: string; className: string; showCheck?: boolean }> = {
  대기: { label: "", className: "" },
  운행중: {
    label: "운행중",
    className: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  완료: {
    label: "완료",
    className:
      "bg-green-600 text-white dark:bg-emerald-500/30 dark:text-emerald-200 border-0 shadow-sm",
    showCheck: true,
  },
};

export function ScheduleCard({ item, onWrite, readOnly = false }: ScheduleCardProps) {
  const badge = statusBadge[item.status];
  const canEdit = item.status === "운행중" || item.status === "완료";
  const isComplete = item.status === "완료";

  return (
    <Card
      className={`p-4 flex flex-col gap-3 ${
        isComplete
          ? "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300/60 dark:border-emerald-700/40"
          : ""
      }`}
    >
      {/* 1행: 시간/노선/메모 + 작성 버튼 */}
      <div className="flex flex-row items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Clock size={18} className="shrink-0 text-zinc-500 dark:text-zinc-400" aria-hidden />
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
              {item.time}
            </span>
            {badge.label && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md ${badge.className}`}
              >
                {badge.showCheck && <Check size={12} strokeWidth={3} aria-hidden />}
                {badge.label}
              </span>
            )}
          </div>
          <p className="mt-1 font-medium text-zinc-800 dark:text-zinc-200">
            {item.route}
          </p>
          {item.memo && (
            <div className="mt-2 flex gap-2 text-sm text-zinc-500 dark:text-zinc-400">
              <MapPin size={14} className="shrink-0 mt-0.5" aria-hidden />
              <span>{item.memo}</span>
            </div>
          )}
        </div>
        <div className="shrink-0">
          {canEdit ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<FileEdit size={16} />}
              onClick={() => onWrite(item)}
              disabled={readOnly}
            >
              수정
            </Button>
          ) : (
            <Button
              size="sm"
              icon={<FileEdit size={16} />}
              onClick={() => onWrite(item)}
              disabled={readOnly}
            >
              작성
            </Button>
          )}
        </div>
      </div>
      {/* 2행: 실적 요약만 카드 전체 너비 한 줄 */}
      {item.log && formatLogSummary(item.log) && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap border-t border-zinc-100 dark:border-zinc-700 pt-3 -mx-4 px-4">
          {formatLogSummary(item.log)}
        </p>
      )}
    </Card>
  );
}
